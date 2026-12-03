import {DragEvent, useCallback, useEffect, useMemo, useState} from 'react';
import {useSearchParams} from 'react-router';
import {toast} from 'react-toastify';
import screenSectionLayoutApi from '@/api/screenSectionLayoutApi';
import EmptyState from '@/components/common/EmptyState';
import Loading from '@/components/common/Loading';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import {useConfirm} from '@/hooks/useConfirm';
import {useEnumLabels} from '@/hooks/useEnumOptions';
import useMediaQuery, {MOBILE_QUERY} from '@/hooks/useMediaQuery';
import {usePermission} from '@/hooks/usePermission';
import {AdminRole} from '@/types/admin';
import {ScreenType, SectionType, ScreenTypeMeta, SectionTypeMeta} from '@/types/screenSectionLayout';
import {
  DEFAULT_SCREEN_APPLICATION,
  DEFAULT_SCREEN_TYPE,
  orderScreenTypes,
  SCREENS_WITHOUT_PREVIEW,
  findScreenTypeMeta,
  findSectionTypeMeta,
  getConfigurableSectionTypes,
  getSectionTypeLabel,
  SCREEN_APPLICATIONS,
  SECTION_CONFIG_ENUM_NAMES,
} from '@/constants/screenSectionLayout';
import {validateSectionLayouts} from '@/utils/validation/screenSectionLayoutValidation';
import useSectionLayoutDraft from './useSectionLayoutDraft';
import SectionLayoutRow, {sectionRowId} from './SectionLayoutRow';
import SectionLayoutCompare from './SectionLayoutCompare';
import SectionPreview from './SectionPreview';
import SectionAddPanel from './SectionAddPanel';
import SectionNav, {SectionNavItem} from './SectionNav';
import {diffSectionLayouts} from './sectionLayoutDiff';

/** 새로고침해도 보던 앱과 화면이 유지되도록 쿼리 파라미터에 남깁니다. */
const APPLICATION_PARAM = 'app';
const SCREEN_PARAM = 'screen';

const resolveInitialApplication = (value: string | null): string =>
  SCREEN_APPLICATIONS.some((app) => app.value === value && app.enabled) ? value! : DEFAULT_SCREEN_APPLICATION;

const ScreenSectionLayoutManagement = () => {
  const confirm = useConfirm();
  const {hasAccess} = usePermission();
  const canManage = hasAccess([AdminRole.OPERATOR]);

  const [searchParams, setSearchParams] = useSearchParams();
  const [application, setApplication] = useState<string>(
    () => resolveInitialApplication(searchParams.get(APPLICATION_PARAM))
  );
  // 존재하지 않는 화면 코드면 화면 목록 조회 후 첫 번째 화면으로 바뀝니다.
  const [screenType, setScreenType] = useState<ScreenType>(
    () => searchParams.get(SCREEN_PARAM) || DEFAULT_SCREEN_TYPE
  );
  const [screenTypes, setScreenTypes] = useState<ScreenTypeMeta[]>([]);
  const [sectionTypes, setSectionTypes] = useState<SectionTypeMeta[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<{ index: number; position: 'before' | 'after' } | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  // 미리보기 블록과 편집 행을 서로 연결해 강조하기 위한 선택 상태
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [homeSectionId, setHomeSectionId] = useState<string | null>(null);

  /*
   * 좁은 화면에서는 미리보기가 편집 목록 위로 쌓여 화면을 다 차지하므로 기본으로 접어둡니다.
   * 2단으로 나뉘는 넓은 화면에서는 항상 펼쳐둡니다.
   */
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const [showPreviewOnMobile, setShowPreviewOnMobile] = useState(false);
  const isPreviewOpen = !isMobile || showPreviewOnMobile;
  const hasPreview = !SCREENS_WITHOUT_PREVIEW.includes(screenType);

  const {
    sections,
    savedSections,
    isDirty,
    reset,
    markSaved,
    addSection,
    updateSection,
    removeSection,
    moveSection,
    moveSectionTo,
    toRequest
  } = useSectionLayoutDraft();

  const screenMeta = findScreenTypeMeta(screenTypes, screenType);
  const editable = canManage && !isSaving;
  // 순서 편집을 지원하지 않는 화면은 섹션 구성이 고정되어 섹션별 노출 여부와 설정값만 편집합니다.
  const fixedLayout = screenMeta?.supportsSectionOrdering === false;
  const orderable = editable && !fixedLayout;
  const useSectionPicker = screenType === 'HOME' && fixedLayout;
  const selectedSectionKey = useSectionPicker
    ? (sections.find((section) => section.sectionId === homeSectionId) ?? sections[0])?.key ?? null
    : activeKey;

  const configurableSectionTypes = useMemo(
    () => getConfigurableSectionTypes(sectionTypes),
    [sectionTypes]
  );

  // 이미 추가된 섹션 중 중복 등록이 불가능한 것은 추가 목록에서 제외합니다.
  const addableSectionTypes = useMemo(() => {
    const usedTypes = new Set(sections.map((section) => section.sectionType));
    return configurableSectionTypes.filter((meta) => meta.allowsMultiple || !usedTypes.has(meta.value));
  }, [configurableSectionTypes, sections]);

  const validation = useMemo(
    () => validateSectionLayouts(screenType, toRequest(), sectionTypes),
    [screenType, sectionTypes, toRequest]
  );

  /** 노출 조건의 기준으로 고를 수 있는 섹션. 각 행에서는 자기 자신을 뺀 목록을 씁니다. */
  const conditionCandidates = useMemo(
    () => sections
      .filter((section) => section.sectionId.trim())
      .map((section) => ({
        key: section.key,
        sectionId: section.sectionId.trim(),
        label: getSectionTypeLabel(sectionTypes, section.sectionType),
        isVisible: section.isVisible,
      })),
    [sections, sectionTypes]
  );

  const enumLabels = useEnumLabels(SECTION_CONFIG_ENUM_NAMES);

  /** 마지막 저장 상태와 현재 편집 상태의 차이 */
  const diff = useMemo(
    () => diffSectionLayouts(savedSections, sections, enumLabels, !fixedLayout),
    [savedSections, sections, enumLabels, fixedLayout]
  );

  /** 미리보기가 없는 화면에서 보여줄 섹션 바로가기 */
  const navItems = useMemo<SectionNavItem[]>(() => {
    const changedIds = new Set(diff.entries
      .filter((entry) => entry.status !== 'unchanged' && entry.status !== 'removed')
      .map((entry) => entry.sectionId));
    return sections.map((section, index) => ({
      key: section.key,
      label: getSectionTypeLabel(sectionTypes, section.sectionType),
      isVisible: section.isVisible,
      hasError: Boolean(validation.itemErrors[index] || validation.configErrors[index]
        || validation.conditionErrors[index]),
      isChanged: changedIds.has(section.sectionId.trim()),
    }));
  }, [diff, sections, sectionTypes, validation]);

  const visibleCount = useMemo(
    () => sections.filter((section) => section.isVisible).length,
    [sections]
  );

  const hiddenCount = sections.length - visibleCount;

  /**
   * 저장 버튼이 비활성화된 이유.
   *
   * 버튼만 회색으로 두면 왜 못 누르는지 알 수 없어, 사유를 헤더에 같이 노출합니다.
   */
  const saveBlockedReason = useMemo(() => {
    if (!canManage) return '레이아웃 수정은 운영자 이상만 가능합니다. 현재는 읽기 전용입니다.';
    if (isLoading || isSaving) return null;
    if (!isDirty) return '변경 사항이 없습니다.';
    if (!validation.isValid) return '입력값에 오류가 있어 저장할 수 없습니다. 아래 표시된 항목을 확인해주세요.';
    return null;
  }, [canManage, isLoading, isSaving, isDirty, validation.isValid]);

  const fetchScreenData = useCallback(async (targetScreenType: ScreenType) => {
    setIsLoading(true);
    setIsLoaded(false);
    try {
      const metadataResponse = await screenSectionLayoutApi.getSectionTypes(application, targetScreenType);
      if (!metadataResponse?.ok) {
        setSectionTypes([]);
        reset([]);
        return;
      }

      const nextSectionTypes = metadataResponse.data?.contents ?? [];
      setSectionTypes(nextSectionTypes);

      // 섹션 타입 목록이 비어 있으면 편집할 수 있는 레이아웃이 없는 화면이라 레이아웃을 조회하지 않습니다.
      if (nextSectionTypes.length === 0) {
        reset([]);
        setIsLoaded(true);
        return;
      }

      const response = await screenSectionLayoutApi.getSectionLayouts(application, targetScreenType);
      if (!response?.ok) {
        return;
      }

      const isFixed = findScreenTypeMeta(screenTypes, targetScreenType)?.supportsSectionOrdering === false;
      reset(response.data?.contents ?? [], isFixed ? nextSectionTypes : undefined);
      setIsLoaded(true);
    } finally {
      setIsLoading(false);
    }
  }, [application, reset, screenTypes]);

  useEffect(() => {
    const loadScreens = async () => {
      setIsLoading(true);
      const response = await screenSectionLayoutApi.getScreens(application);
      if (!response?.ok) {
        setScreenTypes([]);
        setIsLoading(false);
        return;
      }

      const nextScreenTypes = orderScreenTypes(response.data?.contents ?? []);
      setScreenTypes(nextScreenTypes);
      if (nextScreenTypes.length > 0 && !nextScreenTypes.some((screen) => screen.value === screenType)) {
        setScreenType(nextScreenTypes[0].value);
      }
      setIsLoading(false);
    };

    void loadScreens();
    // 화면 메타데이터는 페이지 진입 시와 앱 변경 시에만 조회합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [application]);

  useEffect(() => {
    if (screenTypes.length === 0 || !screenTypes.some((screen) => screen.value === screenType)) return;
    void fetchScreenData(screenType);
  }, [screenType, screenTypes, fetchScreenData]);

  useEffect(() => {
    // 화면 목록을 받기 전에는 아직 유효한 화면인지 모르므로 URL을 건드리지 않습니다.
    if (screenTypes.length === 0) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set(APPLICATION_PARAM, application);
      next.set(SCREEN_PARAM, screenType);
      return next;
    }, {replace: true});
  }, [application, screenType, screenTypes, setSearchParams]);

  // 편집 중 이탈 시 저장되지 않은 변경이 사라지는 것을 브라우저 차원에서 한 번 더 알립니다.
  useEffect(() => {
    if (!isDirty) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const handleScreenTypeChange = async (nextScreenType: ScreenType) => {
    if (nextScreenType === screenType) return;

    if (isDirty) {
      const confirmed = await confirm({
        title: '화면 변경',
        message: '저장하지 않은 변경 사항이 있습니다. 화면을 변경하면 변경 사항이 사라집니다. 계속하시겠습니까?',
        confirmLabel: '변경',
        variant: 'danger'
      });
      if (!confirmed) return;
    }

    setDragIndex(null);
    setDropTarget(null);
    setShowCompare(false);
    setActiveKey(null);
    setScreenType(nextScreenType);
  };

  const handleApplicationChange = async (nextApplication: string) => {
    if (nextApplication === application) return;

    if (isDirty) {
      const confirmed = await confirm({
        title: '앱 변경',
        message: '저장하지 않은 변경 사항이 있습니다. 앱을 변경하면 변경 사항이 사라집니다. 계속하시겠습니까?',
        confirmLabel: '변경',
        variant: 'danger'
      });
      if (!confirmed) return;
    }

    setDragIndex(null);
    setDropTarget(null);
    setShowCompare(false);
    setActiveKey(null);
    // 이전 앱의 화면 목록으로 레이아웃을 조회하지 않도록 비운 뒤 새 앱의 화면 목록을 받습니다.
    setScreenTypes([]);
    setSectionTypes([]);
    reset([]);
    setIsLoaded(false);
    setApplication(nextApplication);
  };

  const handleReload = async () => {
    if (isDirty) {
      const confirmed = await confirm({
        title: '다시 불러오기',
        message: '저장하지 않은 변경 사항이 사라집니다. 다시 불러오시겠습니까?',
        confirmLabel: '다시 불러오기',
        variant: 'danger'
      });
      if (!confirmed) return;
    }

    setActiveKey(null);
    await fetchScreenData(screenType);
  };

  const handleAddSection = (sectionType: SectionType) => {
    if (!editable) return;
    addSection(sectionType);
  };

  const handleRemoveSection = async (index: number) => {
    const section = sections[index];
    const label = findSectionTypeMeta(sectionTypes, section.sectionType)?.label ?? section.sectionType;

    const confirmed = await confirm({
      title: '섹션 제거',
      message: `${label} 섹션을 목록에서 제거하시겠습니까? 저장해야 실제로 반영됩니다.`,
      confirmLabel: '제거',
      variant: 'danger'
    });
    if (!confirmed) return;

    if (activeKey === section.key) {
      setActiveKey(null);
    }
    removeSection(index);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>, index: number) => {
    if (!orderable || dragIndex === null) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    setDropTarget({
      index,
      position: event.clientY > rect.top + rect.height / 2 ? 'after' : 'before'
    });
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault();
    if (!orderable || dragIndex === null) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const position = event.clientY > rect.top + rect.height / 2 ? 'after' : 'before';
    moveSectionTo(dragIndex, index, position);
    setDragIndex(null);
    setDropTarget(null);
  };

  const handleSave = async () => {
    if (!editable || isSaving) return;

    if (!validation.isValid) {
      toast.error(validation.formErrors[0] ?? '입력값을 확인해주세요.');
      return;
    }

    const confirmed = await confirm({
      title: '섹션 레이아웃 전체 교체',
      message: `${screenMeta?.label ?? screenType} 화면의 섹션 구성을 현재 목록으로 통째로 교체합니다.\n`
        + '목록에 없는 섹션은 삭제되며, 다른 사람이 먼저 저장한 내용이 있다면 덮어씁니다.',
      details: [
        {label: '화면', value: `${screenMeta?.label ?? screenType} (${screenType})`},
        {label: '섹션 수', value: `총 ${sections.length}개 (노출 ${visibleCount}개)`},
        {label: '변경 요약', value: describeDiff(diff)}
      ],
      irreversible: true,
      confirmLabel: '전체 저장',
      variant: 'danger'
    });
    if (!confirmed) return;

    setIsSaving(true);
    try {
      const response = await screenSectionLayoutApi.replaceSectionLayouts(application, screenType, {
        sections: toRequest()
      });
      if (!response?.ok) {
        return;
      }

      markSaved(response.data?.contents ?? [], fixedLayout ? sectionTypes : undefined);
      toast.success('섹션 레이아웃이 저장되었습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderSaveButton = (className = '') => (
    <button
      type="button"
      className={`btn btn-primary ${className}`}
      onClick={() => void handleSave()}
      disabled={!editable || !isDirty || !validation.isValid || isLoading}
    >
      {isSaving ? (
        <>
          <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"/>
          저장 중...
        </>
      ) : (
        <>
          <i className="bi bi-save me-1"/>전체 저장
        </>
      )}
    </button>
  );

  const renderSectionList = () => {
    if (isLoaded && sectionTypes.length === 0) {
      return (
        <EmptyState
          icon="bi-layout-text-window"
          title="편집할 수 있는 레이아웃이 없습니다"
          description="이 화면은 서버에 정의된 섹션이 없어 레이아웃을 구성할 수 없습니다."
        />
      );
    }

    if (sections.length === 0) {
      return (
        <EmptyState
          icon="bi-layout-text-window"
          title="등록된 섹션이 없습니다"
          description={isLoaded
            ? '아직 한 번도 저장하지 않은 화면입니다. 유저 화면은 서버 기본 레이아웃으로 조립됩니다. 아래에서 섹션을 추가해주세요.'
            : '섹션 목록을 불러오지 못했습니다. 새로고침을 눌러 다시 시도해주세요.'}
        />
      );
    }

    return (
      <div className="section-list">
        {sections.map((section, index) => (
          <SectionLayoutRow
            key={section.key}
            section={section}
            index={index}
            meta={findSectionTypeMeta(sectionTypes, section.sectionType)}
            error={validation.itemErrors[index]}
            configError={validation.configErrors[index]}
            conditionError={validation.conditionErrors[index]}
            conditionCandidates={conditionCandidates.filter((candidate) => candidate.key !== section.key)}
            editable={editable}
            fixedLayout={fixedLayout}
            orderable={orderable}
            isActive={selectedSectionKey === section.key}
            hidden={useSectionPicker && selectedSectionKey !== section.key}
            isDragging={dragIndex === index}
            dropPosition={dropTarget?.index === index ? dropTarget.position : undefined}
            onDragStart={() => {
              if (orderable) setDragIndex(index);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setDropTarget(null);
            }}
            onDragOver={(event) => handleDragOver(event, index)}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setDropTarget((prev) => (prev?.index === index ? null : prev));
              }
            }}
            onDrop={(event) => handleDrop(event, index)}
            onMoveUp={() => {
              if (orderable) moveSection(index, index - 1);
            }}
            onMoveDown={() => {
              if (orderable) moveSection(index, index + 1);
            }}
            onMoveToTop={() => {
              if (orderable) moveSection(index, 0);
            }}
            onMoveToBottom={() => {
              if (orderable) moveSection(index, sections.length - 1);
            }}
            canMoveUp={index > 0}
            canMoveDown={index < sections.length - 1}
            totalCount={sections.length}
            onChange={(changes) => updateSection(index, changes)}
            onRemove={() => void handleRemoveSection(index)}
            onSelect={() => setActiveKey(section.key)}
          />
        ))}
      </div>
    );
  };

  const renderEditor = () => {
    if (isLoading) {
      return (
        <div className="screen-layout__loading">
          <Loading/>
        </div>
      );
    }

    return (
      <>
        {fixedLayout && !useSectionPicker && (
          <div className="alert alert-info py-2 small" role="note">
            <i className="bi bi-lock me-1"/>
            섹션 구성과 순서가 고정된 화면입니다. 섹션 추가·삭제·순서 변경과 하단 여백 편집 없이 섹션별 설정값만 수정할 수 있습니다.
          </div>
        )}

        {validation.formErrors.length > 0 && sections.length > 0 && (
          <div className="alert alert-danger py-2" role="alert">
            <ul className="mb-0 ps-3 small">
              {validation.formErrors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        {renderSectionList()}

        {canManage && !fixedLayout && sectionTypes.length > 0 && (
          <SectionAddPanel
            addableSectionTypes={addableSectionTypes}
            totalConfigurableCount={configurableSectionTypes.length}
            disabled={!editable}
            onAdd={handleAddSection}
          />
        )}
      </>
    );
  };

  return (
    <div>
      {/* 앱 → 화면 순으로 대상을 고르므로 앱 탭을 가장 위에 둡니다. */}
      <ul className="nav nav-tabs mb-3" role="tablist" aria-label="앱 선택">
        {SCREEN_APPLICATIONS.map((app) => (
          <li key={app.value} className="nav-item" role="presentation">
            <button
              type="button"
              role="tab"
              className={`nav-link${app.value === application ? ' active' : ''}`}
              aria-selected={app.value === application}
              disabled={!app.enabled || isLoading || isSaving}
              title={app.enabled ? undefined : '준비 중입니다'}
              onClick={() => void handleApplicationChange(app.value)}
            >
              {app.label}
              {!app.enabled && <span className="ms-1 small">(준비 중)</span>}
            </button>
          </li>
        ))}
      </ul>

      {/* 화면 수가 많지 않아 선택지를 모두 펼쳐 보여줍니다. 좁은 화면에서는 가로로 스크롤합니다. */}
      {screenTypes.length > 0 && (
        <div className="screen-tabs mb-3" role="tablist" aria-label="화면 선택">
          {screenTypes.map((screen) => (
            <button
              key={screen.value}
              type="button"
              role="tab"
              className={`screen-tabs__item${screen.value === screenType ? ' is-active' : ''}`}
              aria-selected={screen.value === screenType}
              disabled={isLoading || isSaving}
              title={screen.value}
              onClick={() => void handleScreenTypeChange(screen.value)}
            >
              {screen.label}
            </button>
          ))}
        </div>
      )}

      <PageHeader
        description={useSectionPicker
          ? '홈 섹션을 선택해 노출 여부와 세부 설정을 편집하세요. 변경 사항은 전체 저장으로 반영됩니다.'
          : `앱 화면의 섹션 노출 순서와 하단 여백, 노출 여부, 섹션별 설정을 관리합니다. ${hasPreview
          ? '미리보기로 결과를 확인하며 편집한 뒤 ' : '편집한 뒤 '}전체 저장을 눌러 한 번에 반영하세요.`}
        meta={
          <div className="d-flex align-items-center gap-2 flex-wrap">
            {!isLoading && (
              <span className="page-count">
                노출 {visibleCount}개
                {hiddenCount > 0 && <> · <span className="text-danger">미노출 {hiddenCount}개</span></>}
              </span>
            )}

            {saveBlockedReason && (
              <span className="text-body-secondary small">
                <i className="bi bi-info-circle me-1"/>{saveBlockedReason}
              </span>
            )}
          </div>
        }
        actions={
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => void handleReload()}
              disabled={isLoading || isSaving}
            >
              {isLoading ? (
                <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"/>
              ) : (
                <i className="bi bi-arrow-clockwise me-1"/>
              )}
              새로고침
            </button>
            {canManage && renderSaveButton()}
          </div>
        }
      />

      {!canManage && (
        <div className="alert alert-secondary d-flex align-items-center gap-2 py-2" role="status">
          <i className="bi bi-eye"/>
          <span className="small mb-0">읽기 전용 모드입니다. 레이아웃 수정은 운영자 이상만 가능합니다.</span>
        </div>
      )}

      {isDirty && (
        <div className="alert alert-warning d-flex align-items-center gap-2 flex-wrap py-2" role="status">
          <i className="bi bi-exclamation-triangle-fill"/>
          <span className="small mb-0 flex-grow-1">
            저장하지 않은 변경 사항이 있습니다. ({describeDiff(diff)}) 전체 저장을 눌러야 반영됩니다.
          </span>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => setShowCompare((prev) => !prev)}
            aria-expanded={showCompare}
          >
            <i className={`bi ${showCompare ? 'bi-chevron-up' : 'bi-layout-split'} me-1`}/>
            {showCompare ? '비교 닫기' : '전/후 비교'}
          </button>
        </div>
      )}

      {/* 전/후 비교는 좌우 두 목록이라 폭이 필요해, 2단 레이아웃 위에 전체 폭으로 펼칩니다. */}
      {showCompare && isDirty && (
        <div className="mb-3">
          <SectionLayoutCompare
            screenType={screenType}
            sectionTypes={sectionTypes}
            before={savedSections}
            after={sections}
            diff={diff}
          />
        </div>
      )}

      <div className={`screen-layout${useSectionPicker ? ' screen-layout--home' : ''}${
        hasPreview || (sections.length > 0 && !isLoading) ? '' : ' screen-layout--single'
      }`}>
        {/* 미리보기는 스크롤해도 따라오도록 sticky 처리합니다. */}
        {hasPreview && (
          <aside className="screen-layout__preview">
            <SectionCard
              title="미리보기"
              icon="bi-phone"
              aside={isMobile && (
                /* 모바일에서만 접기/펼치기를 제공합니다. 넓은 화면에서는 항상 보입니다. */
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setShowPreviewOnMobile((prev) => !prev)}
                  aria-expanded={showPreviewOnMobile}
                  aria-controls="screen-preview-body"
                >
                  <i className={`bi ${showPreviewOnMobile ? 'bi-chevron-up' : 'bi-chevron-down'} me-1`}/>
                  {showPreviewOnMobile ? '접기' : '펼치기'}
                </button>
              )}
            >
              <div id="screen-preview-body" hidden={!isPreviewOpen}>
                {isLoading ? (
                  <Loading/>
                ) : (
                  <SectionPreview
                    screenType={screenType}
                    screenTypes={screenTypes}
                    sectionTypes={sectionTypes}
                    sections={sections}
                    activeKey={activeKey}
                    onSelect={(key) => {
                      setActiveKey(key);
                      // 목록이 길면 데스크톱에서도 해당 행이 화면 밖에 있으므로 항상 스크롤해줍니다.
                      scrollToSectionRow(key);
                    }}
                  />
                )}
              </div>

              {/* 접혀 있을 때도 현재 구성을 가늠할 수 있게 요약만 남깁니다. */}
              {!isPreviewOpen && !isLoading && (
                <p className="screen-preview__collapsed mb-0">
                  노출 {visibleCount}개 섹션이 순서대로 표시됩니다.
                </p>
              )}
            </SectionCard>
          </aside>
        )}
        {!hasPreview && (useSectionPicker || !isMobile) && sections.length > 0 && !isLoading && (
          <aside className="screen-layout__preview">
            <SectionCard title={useSectionPicker ? '홈 섹션' : '섹션 바로가기'} icon="bi-signpost-split">
              <SectionNav
                items={navItems}
                activeKey={selectedSectionKey}
                picker={useSectionPicker}
                onSelect={(key) => {
                  if (useSectionPicker) {
                    setHomeSectionId(sections.find((section) => section.key === key)?.sectionId ?? null);
                  } else {
                    setActiveKey(key);
                    scrollToSectionRow(key);
                  }
                }}
              />
            </SectionCard>
          </aside>
        )}

        <div className="screen-layout__editor">
          <SectionCard
            title={useSectionPicker ? '섹션 설정' : '섹션 목록'}
            icon={useSectionPicker ? 'bi-sliders' : 'bi-list-ol'}
            description={useSectionPicker ? undefined : fixedLayout
              ? '섹션이 정해진 순서로 고정 배치됩니다. 섹션별 설정값만 수정할 수 있습니다.'
              : '위에 있을수록 화면 위쪽에 노출됩니다. 핸들을 드래그하거나 방향키로 순서를 바꿀 수 있습니다.'}
            aside={!useSectionPicker && !isLoading && (
              <span className="page-count">총 {sections.length}개</span>
            )}
          >
            {renderEditor()}
          </SectionCard>
        </div>
      </div>

      {/* 목록이 길어 헤더의 저장 버튼이 보이지 않을 때도 변경 사항을 바로 저장할 수 있게 하단에 고정합니다. */}
      {canManage && isDirty && (
        <div className="screen-savebar" role="region" aria-label="저장되지 않은 변경 사항">
          <span className="screen-savebar__summary">
            <i className={`bi ${validation.isValid ? 'bi-pencil-square' : 'bi-exclamation-circle text-danger'} me-1`}/>
            {validation.isValid ? describeDiff(diff) : '입력값 오류를 수정해야 저장할 수 있습니다.'}
          </span>
          {renderSaveButton('btn-sm')}
        </div>
      )}
    </div>
  );
};

/**
 * 미리보기에서 고른 섹션의 편집 행으로 스크롤합니다.
 *
 * 모바일에서는 미리보기와 편집 목록이 위아래로 멀리 떨어져 있어, 블록을 눌러도
 * 강조만 되고 어디가 바뀌었는지 보이지 않습니다.
 */
const scrollToSectionRow = (key: string) => {
  const row = document.getElementById(sectionRowId(key));
  // 설정이 긴 섹션은 가운데 정렬하면 제목이 화면 밖으로 밀려나므로 위쪽에 맞춥니다.
  row?.scrollIntoView({behavior: 'smooth', block: 'start'});
};

/** 확인 모달에 넣을 한 줄 변경 요약 */
const describeDiff = (diff: ReturnType<typeof diffSectionLayouts>): string => {
  const parts: string[] = [];
  if (diff.addedCount > 0) parts.push(`추가 ${diff.addedCount}개`);
  if (diff.removedCount > 0) parts.push(`삭제 ${diff.removedCount}개`);
  if (diff.movedCount > 0) parts.push(`순서 변경 ${diff.movedCount}개`);
  if (diff.updatedCount > 0) parts.push(`값 변경 ${diff.updatedCount}개`);
  return parts.length > 0 ? parts.join(' · ') : '변경 없음';
};

export default ScreenSectionLayoutManagement;
