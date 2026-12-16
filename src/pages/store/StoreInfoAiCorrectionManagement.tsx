import {FormEvent, useCallback, useState} from 'react';
import {useNavigate} from 'react-router';
import {toast} from 'react-toastify';
import storeInfoAiCorrectionApi from '@/api/storeInfoAiCorrectionApi';
import PageHeader from '@/components/common/PageHeader';
import FilterCard from '@/components/common/FilterCard';
import SectionCard from '@/components/common/SectionCard';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import Loading from '@/components/common/Loading';
import RelativeTime from '@/components/common/RelativeTime';
import useCursorPagination from '@/hooks/useCursorPagination';
import useInfiniteScroll from '@/hooks/useInfiniteScroll';
import useConfirm from '@/hooks/useConfirm';
import {usePermission} from '@/hooks/usePermission';
import {useEnumLabels} from '@/hooks/useEnumOptions';
import {useImageViewer} from '@/hooks/useImageViewer';
import {AdminRole} from '@/types/admin';
import {ApiResponse} from '@/types/api';
import {
  STORE_INFO_AI_CORRECTION_DECISION,
  STORE_INFO_AI_CORRECTION_ENUM_NAMES,
  STORE_INFO_AI_CORRECTION_STATUS,
  StoreInfoAiCorrection,
  StoreInfoAiCorrectionImage,
  StoreInfoAiCorrectionItem,
  StoreInfoAiCorrectionStatus
} from '@/types/storeInfoAiCorrection';
import {
  CORRECTION_DECISION_BADGE,
  CORRECTION_DECISION_FALLBACK_LABELS,
  CORRECTION_STATUS_BADGE_CLASS,
  CORRECTION_STATUS_FALLBACK_LABELS,
  formatConfidence,
  formatCorrectionValue,
  isKnownAttributeType
} from '@/utils/display/storeInfoAiCorrectionDisplay';
import StoreDetailModal from './StoreDetailModal';

const PAGE_SIZE = 20;
const ENUM_NAMES = Object.values(STORE_INFO_AI_CORRECTION_ENUM_NAMES);
const STATUS_FILTERS: (StoreInfoAiCorrectionStatus | null)[] = [
  STORE_INFO_AI_CORRECTION_STATUS.PENDING,
  STORE_INFO_AI_CORRECTION_STATUS.APPLIED,
  STORE_INFO_AI_CORRECTION_STATUS.DISMISSED,
  STORE_INFO_AI_CORRECTION_STATUS.NO_PROPOSAL,
  null,
];

/** 다른 어드민이 먼저 처리했거나 이미 처리된 기록 */
const ALREADY_PROCESSED_ERROR = 'already_processed_store_info_ai_correction';

type ProcessType = 'apply' | 'dismiss';

const CorrectionImages = ({images, storeName}: { images: StoreInfoAiCorrectionImage[]; storeName: string }) => {
  const openImageViewer = useImageViewer();
  if (images.length === 0) {
    return <div className="aic-empty"><i className="bi bi-image me-1"/>분석 이미지 정보가 없습니다</div>;
  }
  const viewable = images.filter(image => image.imageUrl);
  return (
    <div className="aic-images">
      {images.map(image => image.imageUrl ? (
        <button key={image.storeImageId} type="button" className="review-thumb review-thumb--zoomable"
                title={`이미지 #${image.storeImageId} · 크게 보기`}
                onClick={() => openImageViewer(viewable.map(img => img.imageUrl!), viewable.indexOf(image))}>
          <img src={image.imageUrl} alt={`${storeName} 분석 이미지 #${image.storeImageId}`} loading="lazy"/>
          <span className="aic-images__id">#{image.storeImageId}</span>
        </button>
      ) : (
        <div key={image.storeImageId} className="review-thumb aic-images__deleted" title="삭제된 이미지">
          <i className="bi bi-image-alt" aria-hidden="true"/>
          <span>삭제됨</span>
          <span className="aic-images__id">#{image.storeImageId}</span>
        </div>
      ))}
    </div>
  );
};

interface CorrectionItemRowProps {
  item: StoreInfoAiCorrectionItem;
  labelOf: (enumName: string, value: string, fallback?: string) => string;
}

const CorrectionItemDiff = ({item}: { item: StoreInfoAiCorrectionItem }) => {
  const isRejected = item.decision === STORE_INFO_AI_CORRECTION_DECISION.REJECTED;
  // 알 수 없는 속성의 값 객체는 에러 없이 무시합니다. (거절 항목의 AI 원본 제안은 그대로 보여줌)
  const known = isKnownAttributeType(item.attributeType);
  const before = known ? formatCorrectionValue(item.before) : null;
  const after = known ? formatCorrectionValue(item.after) : null;

  if (!known && !isRejected) return null;

  const beforeNode = known && (
    <span className={`aic-value aic-value--before ${before == null ? 'aic-value--none' : ''}`}>
      {before ?? '값 없음'}
    </span>
  );

  if (isRejected) {
    // 거절 항목은 반영 대상이 아니라 after가 항상 null이므로, AI가 제안한 원문을 파싱 없이 보여줍니다.
    return (
      <div className="aic-item__diff">
        {beforeNode}
        {beforeNode && <i className="bi bi-arrow-right aic-item__arrow" aria-label="AI 제안"/>}
        {item.rawSuggestion ? (
          <code className="aic-value aic-value--raw" title="AI 원본 제안">{item.rawSuggestion}</code>
        ) : (
          <span className="aic-value aic-value--before aic-value--none">AI 원본 제안 없음</span>
        )}
      </div>
    );
  }

  return (
    <div className="aic-item__diff">
      {beforeNode}
      <i className="bi bi-arrow-right aic-item__arrow" aria-label="변경"/>
      <span className={`aic-value aic-value--after ${after == null ? 'aic-value--none' : ''}`}>
        {after ?? '값 삭제'}
      </span>
    </div>
  );
};

const CorrectionItemRow = ({item, labelOf}: CorrectionItemRowProps) => {
  const decisionBadge = CORRECTION_DECISION_BADGE[item.decision];
  const isRejected = item.decision === STORE_INFO_AI_CORRECTION_DECISION.REJECTED;

  return (
    <li className={`aic-item ${isRejected ? 'aic-item--rejected' : ''}`}>
      <div className="aic-item__head">
        <span className="aic-item__attr">
          {labelOf(STORE_INFO_AI_CORRECTION_ENUM_NAMES.attributeType, item.attributeType)}
        </span>
        <span className="badge text-bg-light border">
          {labelOf(STORE_INFO_AI_CORRECTION_ENUM_NAMES.action, item.action)}
        </span>
        <span className="aic-item__confidence" title="AI 신뢰도">
          <i className="bi bi-robot me-1" aria-hidden="true"/>신뢰도 {formatConfidence(item.confidence)}
        </span>
        <span className={`badge ms-auto ${decisionBadge?.className ?? 'text-bg-secondary'}`}>
          {decisionBadge && <i className={`bi ${decisionBadge.icon} me-1`} aria-hidden="true"/>}
          {labelOf(STORE_INFO_AI_CORRECTION_ENUM_NAMES.decision, item.decision,
            CORRECTION_DECISION_FALLBACK_LABELS[item.decision])}
        </span>
      </div>
      <CorrectionItemDiff item={item}/>
      {isRejected && item.rejectReason && (
        <div className="aic-item__reason"><i className="bi bi-exclamation-triangle me-1"/>{item.rejectReason}</div>
      )}
      {item.evidenceStoreImageIds.length > 0 && (
        <div className="aic-item__evidence">
          근거 이미지 {item.evidenceStoreImageIds.map(id => `#${id}`).join(', ')}
        </div>
      )}
    </li>
  );
};

const StoreInfoAiCorrectionManagement = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const {hasAccess} = usePermission();
  const canProcess = hasAccess([AdminRole.OPERATOR]);

  const enumLabels = useEnumLabels(ENUM_NAMES);
  const labelOf = (enumName: string, value: string, fallback?: string) =>
    enumLabels[enumName]?.[value] ?? fallback ?? value;
  const statusLabel = (status: StoreInfoAiCorrectionStatus | null) => status
    ? labelOf(STORE_INFO_AI_CORRECTION_ENUM_NAMES.status, status, CORRECTION_STATUS_FALLBACK_LABELS[status])
    : '전체';

  const [status, setStatus] = useState<StoreInfoAiCorrectionStatus | null>(STORE_INFO_AI_CORRECTION_STATUS.PENDING);
  const [storeIdInput, setStoreIdInput] = useState('');
  const [storeId, setStoreId] = useState<string | null>(null);
  const [processing, setProcessing] = useState<{ id: string; type: ProcessType } | null>(null);
  const [selectedStore, setSelectedStore] = useState<{ storeId: string; name: string } | null>(null);

  // 조건을 바꾸면 deps로 커서를 버리고 첫 페이지부터 다시 조회합니다. (커서 사용 중 조건 변경 금지)
  const fetchCorrections = useCallback(
    (cursor: string | null) => storeInfoAiCorrectionApi.getCorrections({status, storeId}, cursor, PAGE_SIZE),
    [status, storeId]
  );

  const {items: corrections, setItems, isLoading, hasMore, error, refresh, loadMore} =
    useCursorPagination<StoreInfoAiCorrection>({
      fetcher: fetchCorrections,
      deps: [status, storeId],
      errorMessage: 'AI 보정 기록을 불러오는데 실패했습니다.'
    });

  const {loadMoreRef} = useInfiniteScroll({hasMore, isLoading, onLoadMore: loadMore, threshold: 0.1});

  const replaceCorrection = (updated: StoreInfoAiCorrection) =>
    setItems(prev => prev.map(item => item.correctionId === updated.correctionId ? updated : item));

  const handleStoreIdSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = storeIdInput.trim();
    if (trimmed && !/^\d+$/.test(trimmed)) {
      toast.warning('가게 ID는 숫자로 입력해주세요.');
      return;
    }
    setStoreId(trimmed || null);
  };

  const clearStoreId = () => {
    setStoreIdInput('');
    setStoreId(null);
  };

  /** 이미 처리된 기록이면 해당 기록만 다시 조회해 최신 상태로 바꿉니다. 실패하면 목록 전체를 새로고침합니다. */
  const reloadCorrection = async (correctionId: string) => {
    const response = await storeInfoAiCorrectionApi.getCorrection(correctionId);
    if (response.ok && response.data) {
      replaceCorrection(response.data);
    } else {
      refresh();
    }
  };

  /** 공통 에러 토스트를 끈 호출이므로 인증/권한/이미 처리됨 안내를 여기서 담당합니다. */
  const handleProcessError = async (response: ApiResponse<unknown>, correctionId: string) => {
    if (response.error === 'unauthorized') {
      toast.error('세션이 만료되었습니다. 다시 로그인해주세요.');
      navigate('/');
      return;
    }
    if (response.error === 'forbidden_access_denied') {
      toast.error('AI 보정 처리 권한이 없습니다. 운영자 이상만 처리할 수 있습니다.');
      return;
    }
    if (response.error === ALREADY_PROCESSED_ERROR) {
      toast.warning(response.message || '이미 처리된 기록입니다.');
      await reloadCorrection(correctionId);
      return;
    }
    toast.error(response.message || '처리에 실패했습니다.');
  };

  const handleProcess = async (correction: StoreInfoAiCorrection, type: ProcessType) => {
    if (processing) return;
    const isApply = type === 'apply';
    const proposedCount = correction.items
      .filter(item => item.decision === STORE_INFO_AI_CORRECTION_DECISION.PROPOSED).length;
    const confirmed = await confirm({
      title: isApply ? 'AI 보정 반영' : 'AI 보정 미반영',
      message: isApply
        ? '제안된 항목을 가게 정보에 반영합니다. 분석 이후 값이 바뀐 항목은 덮어쓰지 않고 건너뜁니다.'
        : '이 기록의 제안을 가게 정보에 반영하지 않기로 처리합니다. 가게 정보는 변경되지 않습니다.',
      details: [
        {label: '가게', value: `${correction.storeName ?? '조회 불가'} (#${correction.storeId})`},
        {label: '반영 제안 항목', value: `${proposedCount}건`},
      ],
      irreversible: true,
      confirmLabel: isApply ? '반영' : '미반영',
      variant: isApply ? 'primary' : 'warning'
    });
    if (!confirmed) return;

    setProcessing({id: correction.correctionId, type});
    try {
      const response = isApply
        ? await storeInfoAiCorrectionApi.apply(correction.correctionId)
        : await storeInfoAiCorrectionApi.dismiss(correction.correctionId);
      if (response.ok && response.data) {
        // 반영 결과는 문서 status가 아니라 항목별 decision으로 확인하므로, 목록에서 빼지 않고 응답으로 교체합니다.
        replaceCorrection(response.data);
        if (isApply) {
          const results = response.data.items;
          const appliedCount = results
            .filter(item => item.decision === STORE_INFO_AI_CORRECTION_DECISION.APPLIED).length;
          const skippedCount = results
            .filter(item => item.decision === STORE_INFO_AI_CORRECTION_DECISION.SKIPPED_CONCURRENT_UPDATE).length;
          const message = `반영 처리했습니다. (반영 ${appliedCount}건${skippedCount > 0 ? `, 건너뜀 ${skippedCount}건` : ''})`;
          if (appliedCount === 0) toast.warning(message); else toast.success(message);
        } else {
          toast.success('미반영 처리했습니다.');
        }
        return;
      }
      await handleProcessError(response, correction.correctionId);
    } finally {
      setProcessing(null);
    }
  };

  const renderCorrection = (correction: StoreInfoAiCorrection) => {
    const storeName = correction.storeName ?? '가게 정보 조회 불가';
    const isProcessing = processing?.id === correction.correctionId;
    const actionable = canProcess && correction.status === STORE_INFO_AI_CORRECTION_STATUS.PENDING;
    const statusBadgeClass = CORRECTION_STATUS_BADGE_CLASS[correction.status] ?? 'text-bg-secondary';

    return (
      <li key={correction.correctionId} className={`aic-card ${isProcessing ? 'aic-card--processing' : ''}`}>
        <div className="aic-card__head">
          <div className="min-w-0">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className={`badge ${statusBadgeClass}`}>{statusLabel(correction.status)}</span>
              {correction.storeName ? (
                <button type="button" className="aic-card__store"
                        onClick={() => setSelectedStore({storeId: correction.storeId, name: correction.storeName!})}
                        aria-label={`${storeName} 상세 보기`}>
                  {storeName}<i className="bi bi-box-arrow-up-right ms-1" aria-hidden="true"/>
                </button>
              ) : (
                <span className="aic-card__store aic-card__store--missing">{storeName}</span>
              )}
              <span className="aic-card__id">#{correction.storeId}</span>
            </div>
          </div>
          <div className="aic-card__meta">
            {correction.createdAt && <span>분석 <RelativeTime date={correction.createdAt}/></span>}
            {correction.processedAt && (
              <span>
                처리 <RelativeTime date={correction.processedAt}/>
                {correction.processedAdminId && ` · 관리자 #${correction.processedAdminId}`}
              </span>
            )}
          </div>
        </div>

        <div className="aic-card__body">
          <div className="aic-card__section">
            <span className="aic-card__label">분석 이미지</span>
            <CorrectionImages images={correction.images} storeName={storeName}/>
          </div>
          <div className="aic-card__section">
            <span className="aic-card__label">
              보정 항목 {correction.items.length > 0 && <span className="page-count">{correction.items.length}</span>}
            </span>
            {correction.items.length === 0 ? (
              <div className="aic-empty"><i className="bi bi-check2 me-1"/>반영할 제안이 없습니다</div>
            ) : (
              <ul className="aic-items">
                {correction.items.map((item, index) => (
                  <CorrectionItemRow key={`${item.attributeType}-${index}`} item={item} labelOf={labelOf}/>
                ))}
              </ul>
            )}
          </div>
        </div>

        {actionable && (
          <div className="aic-card__foot">
            {isProcessing && (
              <span className="small text-muted me-auto">
                <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"/>
                처리 중입니다.
              </span>
            )}
            <button type="button" className="btn btn-sm btn-outline-secondary"
                    onClick={() => handleProcess(correction, 'dismiss')} disabled={!!processing}>
              <i className="bi bi-x-circle me-1"/>미반영
            </button>
            <button type="button" className="btn btn-sm btn-primary"
                    onClick={() => handleProcess(correction, 'apply')} disabled={!!processing}>
              <i className="bi bi-check2-circle me-1"/>반영
            </button>
          </div>
        )}
      </li>
    );
  };

  const renderList = () => {
    if (error && corrections.length === 0) return <ErrorState message={error} onRetry={refresh}/>;
    if (isLoading && corrections.length === 0) return <div className="text-center py-4"><Loading/></div>;
    if (corrections.length === 0) {
      return (
        <EmptyState
          icon="bi-check2-circle"
          title="AI 보정 기록이 없습니다"
          description={status === STORE_INFO_AI_CORRECTION_STATUS.PENDING
            ? '반영 대기 중인 기록이 없습니다.'
            : '조건에 맞는 기록이 없습니다.'}
        />
      );
    }
    return (
      <>
        <ul className="aic-list">{corrections.map(renderCorrection)}</ul>
        <div ref={loadMoreRef} className="text-center py-3" style={{display: hasMore ? 'block' : 'none'}}>
          {isLoading && <Loading/>}
        </div>
      </>
    );
  };

  return (
    <div>
      <PageHeader
        description="가게 이미지를 AI로 분석해 만든 가게 정보 보정 제안을 검토하고, 가게 정보에 반영하거나 반영하지 않기로 처리합니다."
        actions={
          <button className="btn btn-outline-primary" onClick={refresh} disabled={isLoading}>
            <i className="bi bi-arrow-clockwise me-1"/>새로고침
          </button>
        }
      />

      <FilterCard>
        <div className="filter-chips" role="group" aria-label="보정 기록 상태">
          {STATUS_FILTERS.map(option => (
            <button
              key={option ?? 'ALL'}
              type="button"
              className={`filter-chip ${status === option ? 'filter-chip--active' : ''}`}
              onClick={() => setStatus(option)}
              disabled={!!processing}
              aria-pressed={status === option}
            >
              {statusLabel(option)}
            </button>
          ))}
        </div>
        <form className="d-flex flex-wrap gap-2 mt-3" onSubmit={handleStoreIdSubmit}>
          <input
            type="text"
            inputMode="numeric"
            className="form-control"
            style={{maxWidth: 240}}
            placeholder="가게 ID (전체 가게는 비워두세요)"
            aria-label="가게 ID"
            value={storeIdInput}
            onChange={e => setStoreIdInput(e.target.value)}
          />
          <button type="submit" className="btn btn-outline-primary" disabled={!!processing}>
            <i className="bi bi-search me-1"/>조회
          </button>
          {storeId && (
            <button type="button" className="btn btn-outline-secondary" onClick={clearStoreId}
                    disabled={!!processing}>
              가게 필터 해제
            </button>
          )}
        </form>
        <p className="form-field__hint mb-0 mt-2">
          최신순으로 표시합니다. 반영은 기록 단위로 처리되며, 분석 이후 값이 바뀐 항목은 덮어쓰지 않고 건너뜁니다.
          처리 후에는 되돌릴 수 없습니다.
          {!canProcess && ' 반영·미반영은 운영자 이상만 처리할 수 있습니다.'}
        </p>
      </FilterCard>

      <SectionCard
        title="AI 보정 기록"
        icon="bi-stars"
        aside={corrections.length > 0 && (
          <span className="page-count">{corrections.length.toLocaleString()}{hasMore ? '+' : ''}건</span>
        )}
      >
        {renderList()}
      </SectionCard>

      <StoreDetailModal
        show={!!selectedStore}
        onHide={() => setSelectedStore(null)}
        store={selectedStore}
        onStoreDeleted={() => {
          setSelectedStore(null);
          refresh();
        }}
      />
    </div>
  );
};

export default StoreInfoAiCorrectionManagement;
