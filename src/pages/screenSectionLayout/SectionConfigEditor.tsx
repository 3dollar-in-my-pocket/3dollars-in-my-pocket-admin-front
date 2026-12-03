import React, {useEffect, useState} from 'react';
import {
  CarouselPlacement,
  ScreenSectionLayoutConfig,
  SectionConfigFieldMeta,
  SectionConfigValue,
  SectionType
} from '@/types/screenSectionLayout';
import {getSectionConfigs} from '@/constants/screenSectionLayout';
import {
  buildDefaultConfig,
  findConfigMeta,
  SectionConfigError
} from '@/utils/sectionConfigUtils';
import useEnumOptions from '@/hooks/useEnumOptions';

/** 빈 입력은 미입력(undefined)으로, 숫자가 아닌 값은 NaN으로 두어 저장 전 검증에서 걸러지게 합니다. */
const parseNumber = (text: string): number | undefined => {
  const trimmed = text.trim();
  return trimmed ? Number(trimmed) : undefined;
};

/** 쉼표나 공백으로 구분한 정수 목록. 빈 토큰은 무시합니다. */
const parseNumberList = (text: string): number[] =>
  text.split(/[\s,]+/).filter(Boolean).map(Number);

const formatNumber = (value: unknown): string =>
  typeof value === 'number' ? String(value) : '';

const formatNumberList = (value: unknown): string =>
  Array.isArray(value) ? value.join(', ') : '';

interface TextValueInputProps {
  id: string;
  value: unknown;
  parse: (text: string) => SectionConfigValue | undefined;
  format: (value: unknown) => string;
  inputMode: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  placeholder?: string;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: SectionConfigValue | undefined) => void;
}

/**
 * 숫자/숫자 목록 입력.
 *
 * "1." 이나 "3, " 처럼 입력 도중의 문자열은 숫자로 바꾸면 사라지므로, 입력 문자열은 따로 들고 있다가
 * 외부에서 값이 바뀐 경우(다시 불러오기, 설정 타입 변경 등)에만 다시 맞춥니다.
 */
const TextValueInput: React.FC<TextValueInputProps> = ({
                                                         id,
                                                         value,
                                                         parse,
                                                         format,
                                                         inputMode,
                                                         placeholder,
                                                         disabled,
                                                         invalid,
                                                         onChange
                                                       }) => {
  const [text, setText] = useState(() => format(value));

  useEffect(() => {
    if (format(parse(text)) !== format(value)) {
      setText(format(value));
    }
    // 입력 중인 문자열(text)이 바뀔 때는 동기화하지 않습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <input
      id={id}
      type="text"
      inputMode={inputMode}
      className={`form-control form-control-sm ${invalid ? 'is-invalid' : ''}`}
      value={text}
      placeholder={placeholder}
      disabled={disabled}
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => {
        setText(event.target.value);
        onChange(parse(event.target.value));
      }}
    />
  );
};

interface EnumSelectInputProps {
  id: string;
  enumName?: string;
  value: unknown;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: SectionConfigValue | undefined) => void;
}

/** 서버 enum 선택지로 값을 고르는 입력. 저장된 값이 선택지에 없어도 그대로 보여주고 유지합니다. */
const EnumSelectInput: React.FC<EnumSelectInputProps> = ({id, enumName, value, disabled, invalid, onChange}) => {
  const {options, isLoading, isError} = useEnumOptions(enumName);
  const selected = typeof value === 'string' ? value : '';
  const isUnknownValue = selected !== '' && !isLoading && !options.some((option) => option.value === selected);

  return (
    <>
      <select
        id={id}
        className={`form-select form-select-sm ${invalid ? 'is-invalid' : ''}`}
        value={selected}
        disabled={disabled || isLoading}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onChange(event.target.value || undefined)}
      >
        <option value="">{isLoading ? '불러오는 중...' : '선택해주세요'}</option>
        {isUnknownValue && <option value={selected}>{selected}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label === option.value ? option.value : `${option.label} (${option.value})`}
          </option>
        ))}
      </select>
      {isError && <span className="form-text text-danger">선택지를 불러오지 못했습니다.</span>}
    </>
  );
};

interface StringListToggleInputProps {
  id: string;
  field: SectionConfigFieldMeta;
  value: unknown;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: SectionConfigValue | undefined) => void;
}

/** 서버 enum 또는 필드 선택지를 토글하는 입력. 선택지에 없는 저장값도 보여주고 유지합니다. */
const StringListToggleInput: React.FC<StringListToggleInputProps> = ({
                                                                       id,
                                                                       field,
                                                                       value,
                                                                       disabled,
                                                                       invalid,
                                                                       onChange
                                                                     }) => {
  const {options: enumOptions, isLoading, isError, isMissing} = useEnumOptions(field.enumName);
  const selected = Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  const options = field.enumName ? enumOptions : field.options ?? [];
  const unknownOptions = selected
    .filter((item) => !options.some((option) => option.value === item))
    .map((item) => ({value: item, label: item}));

  const toggle = (optionValue: string) => {
    onChange(selected.includes(optionValue)
      ? selected.filter((item) => item !== optionValue)
      : [...selected, optionValue]);
  };

  return (
    <div
      id={id}
      className={`section-config__presets ${invalid ? 'is-invalid' : ''}`}
      role="group"
      aria-label={field.label}
    >
      {isLoading && <span className="form-text">선택지를 불러오는 중...</span>}
      {isError && <span className="form-text text-danger">선택지를 불러오지 못했습니다.</span>}
      {isMissing && <span className="form-text text-warning-emphasis">서버에서 선택지를 제공하지 않습니다.</span>}
      {[...options, ...unknownOptions].map((option) => {
        const isSelected = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            className={`margin-picker__chip ${isSelected ? 'is-selected' : ''}`}
            title={option.value}
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={(event) => {
              event.stopPropagation();
              toggle(option.value);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

interface OrderedListInputProps {
  id: string;
  field: SectionConfigFieldMeta;
  value: unknown;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: SectionConfigValue | undefined) => void;
}

/**
 * 서버 enum 선택지를 골라 순서를 정하는 입력. 선택한 순서가 곧 저장 순서입니다.
 * 선택지에 없는 저장값도 보여주고 유지하되, 서버가 거절할 수 있어 경고합니다.
 */
const OrderedListInput: React.FC<OrderedListInputProps> = ({
                                                                     id,
                                                                     field,
                                                                     value,
                                                                     disabled,
                                                                     invalid,
                                                                     onChange
                                                                   }) => {
  const {options, isLoading, isError, isMissing} = useEnumOptions(field.enumName);
  const selected = Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  const labelOf = (item: string) => options.find((option) => option.value === item)?.label ?? item;
  // 선택지를 확인할 수 없을 때(조회 중/실패/서버 미제공)는 값을 지원하지 않는다고 단정하지 않습니다.
  const isKnown = (item: string) =>
    isLoading || isError || isMissing || options.some((option) => option.value === item);
  const unselected = options.filter((option) => !selected.includes(option.value));
  const isFull = field.maxItems !== undefined && selected.length >= field.maxItems;

  const move = (from: number, to: number) => {
    const next = [...selected];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  return (
    <div id={id} className={`section-config__ordered ${invalid ? 'is-invalid' : ''}`}>
      {selected.length === 0 ? (
        <div className="small text-warning-emphasis">
          <i className="bi bi-eye-slash me-1"/>
          {field.minItems ? `${field.minItems}개 이상 선택해야 합니다.` : '선택한 항목이 없어 모두 숨겨집니다.'}
        </div>
      ) : (
        <ol className="section-config__ordered-list" aria-label={`${field.label} 순서`}>
          {selected.map((item, index) => {
            const label = labelOf(item);
            const lastIndex = selected.length - 1;
            const moves = [
              {label: '맨 위로', icon: 'bi-chevron-bar-up', to: 0, unavailable: index === 0},
              {label: '위로', icon: 'bi-chevron-up', to: index - 1, unavailable: index === 0},
              {label: '아래로', icon: 'bi-chevron-down', to: index + 1, unavailable: index === lastIndex},
              {label: '맨 아래로', icon: 'bi-chevron-bar-down', to: lastIndex, unavailable: index === lastIndex},
            ];
            return (
              <li key={item} className="section-config__ordered-item section-config__sortable-item">
                <span className="section-config__ordered-index">{index + 1}</span>
                <span className="section-config__ordered-label" title={item}>
                  {label}
                  {!isKnown(item) && <span className="text-danger ms-1">(지원하지 않는 값: {item})</span>}
                </span>
                <div className="section-config__sort-actions" role="group" aria-label={`${label} 편집`}>
                  {moves.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      disabled={disabled || action.unavailable}
                      aria-label={`${label} ${action.label} 이동`}
                      title={`${action.label} 이동`}
                      onClick={() => move(index, action.to)}
                    >
                      <i className={`bi ${action.icon}`} aria-hidden="true"/>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    disabled={disabled}
                    aria-label={`${label} 빼기`}
                    title="빼기"
                    onClick={() => onChange(selected.filter((_, i) => i !== index))}
                  >
                    <i className="bi bi-x-lg" aria-hidden="true"/>
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {isLoading && <span className="form-text">선택지를 불러오는 중...</span>}
      {isError && <span className="form-text text-danger">선택지를 불러오지 못했습니다.</span>}
      {isMissing && <span className="form-text text-warning-emphasis">서버에서 선택지를 제공하지 않습니다.</span>}
      {unselected.length > 0 && (
        <div className="section-config__presets" role="group" aria-label={`${field.label} 추가`}>
          {unselected.map((option) => (
            <button
              key={option.value}
              type="button"
              className="margin-picker__chip"
              title={option.value}
              disabled={disabled || isFull}
              onClick={() => onChange([...selected, option.value])}
            >
              <i className="bi bi-plus me-1"/>
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface CarouselPlacementListInputProps {
  id: string;
  field: SectionConfigFieldMeta;
  value: unknown;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: SectionConfigValue | undefined) => void;
}

/**
 * 목록 위치마다 노출할 캐러셀을 지정하는 입력. 캐러셀 선택지는 서버 enum(field.enumName)에서 조회합니다.
 * 한 캐러셀은 한 위치에만 둘 수 있어, 다른 행에서 고른 캐러셀은 선택지에서 뺍니다. 선택지에 없는 저장값은 그대로 유지합니다.
 */
const CarouselPlacementListInput: React.FC<CarouselPlacementListInputProps> = ({
                                                                                 id,
                                                                                 field,
                                                                                 value,
                                                                                 disabled,
                                                                                 invalid,
                                                                                 onChange
                                                                               }) => {
  const {options, isLoading, isError, isMissing} = useEnumOptions(field.enumName);
  const placements: CarouselPlacement[] = Array.isArray(value) ? value as CarouselPlacement[] : [];
  const usedIds = placements.map((placement) => placement.carouselId);
  const canAdd = !disabled && (isLoading || isError || isMissing || usedIds.length < options.length);

  const update = (index: number, patch: Partial<CarouselPlacement>) =>
    onChange(placements.map((placement, i) => (i === index ? {...placement, ...patch} : placement)));

  return (
    <div id={id} className={`section-config__ordered ${invalid ? 'is-invalid' : ''}`}>
      {placements.length > 0 && (
        <ul className="section-config__ordered-list" aria-label={field.label}>
          {placements.map((placement, index) => {
            const rowLabel = `${field.label} ${index + 1}번째`;
            const isUnknown = placement.carouselId !== ''
              && !options.some((option) => option.value === placement.carouselId);
            const available = options.filter((option) =>
              option.value === placement.carouselId || !usedIds.includes(option.value));
            return (
              <li key={index} className="section-config__ordered-item section-config__placement">
                <div className="section-config__number-input">
                  <TextValueInput
                    id={`${id}-${index}-position`}
                    value={placement.position}
                    parse={parseNumber}
                    format={formatNumber}
                    inputMode="numeric"
                    placeholder="위치"
                    disabled={disabled}
                    invalid={invalid}
                    onChange={(position) => update(index, {position: position as number | undefined})}
                  />
                  <span className="small text-body-secondary text-nowrap">번째</span>
                </div>
                <select
                  className={`form-select form-select-sm ${invalid ? 'is-invalid' : ''}`}
                  value={placement.carouselId}
                  disabled={disabled || isLoading}
                  aria-label={`${rowLabel} 캐러셀`}
                  onChange={(event) => update(index, {carouselId: event.target.value})}
                >
                  <option value="">{isLoading ? '불러오는 중...' : '캐러셀 선택'}</option>
                  {isUnknown && !isLoading && <option value={placement.carouselId}>{placement.carouselId}</option>}
                  {available.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label === option.value ? option.value : `${option.label} (${option.value})`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-sm btn-link p-0 text-danger"
                  disabled={disabled}
                  aria-label={`${rowLabel} 빼기`}
                  onClick={() => onChange(placements.filter((_, i) => i !== index))}
                >
                  <i className="bi bi-x-lg"/>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {isError && <span className="form-text text-danger">선택지를 불러오지 못했습니다.</span>}
      {isMissing && <span className="form-text text-warning-emphasis">서버에서 선택지를 제공하지 않습니다.</span>}
      <div>
        <button
          type="button"
          className="margin-picker__chip"
          disabled={!canAdd}
          onClick={() => onChange([...placements, {position: undefined, carouselId: ''}])}
        >
          <i className="bi bi-plus me-1"/>
          캐러셀 추가
        </button>
      </div>
    </div>
  );
};

interface ConfigFieldInputProps {
  id: string;
  field: SectionConfigFieldMeta;
  value: unknown;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: SectionConfigValue | undefined) => void;
}

const ConfigFieldInput: React.FC<ConfigFieldInputProps> = ({id, field, value, disabled, invalid, onChange}) => {
  switch (field.valueType) {
    case 'BOOLEAN':
      return (
        <div className="form-check form-switch mb-0">
          <input
            id={id}
            className="form-check-input"
            type="checkbox"
            role="switch"
            checked={value === true}
            disabled={disabled}
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => onChange(event.target.checked)}
          />
          <label className="form-check-label small" htmlFor={id}>
            {value === true ? '사용' : '사용 안 함'}
          </label>
        </div>
      );
    case 'INTEGER':
    case 'DECIMAL':
      return (
        <div className="section-config__number">
          <div className="section-config__number-input">
            <TextValueInput
              id={id}
              value={value}
              parse={parseNumber}
              format={formatNumber}
              inputMode={field.valueType === 'INTEGER' ? 'numeric' : 'decimal'}
              disabled={disabled}
              invalid={invalid}
              onChange={onChange}
            />
            {field.unit && <span className="small text-body-secondary">{field.unit}</span>}
          </div>
          {field.presets && field.presets.length > 0 && (
            <div className="section-config__presets" role="group" aria-label={`${field.label} 추천값`}>
              {field.presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`margin-picker__chip ${value === preset ? 'is-selected' : ''}`}
                  disabled={disabled}
                  aria-pressed={value === preset}
                  onClick={(event) => {
                    event.stopPropagation();
                    onChange(preset);
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    case 'INTEGER_LIST':
      return (
        <TextValueInput
          id={id}
          value={value}
          parse={parseNumberList}
          format={formatNumberList}
          inputMode="text"
          placeholder="예: 3, 8"
          disabled={disabled}
          invalid={invalid}
          onChange={onChange}
        />
      );
    case 'STRING_LIST':
      return (
        <StringListToggleInput
          id={id}
          field={field}
          value={value}
          disabled={disabled}
          invalid={invalid}
          onChange={onChange}
        />
      );
    case 'ORDERED_STRING_LIST':
      return (
        <OrderedListInput
          id={id}
          field={field}
          value={value}
          disabled={disabled}
          invalid={invalid}
          onChange={onChange}
        />
      );
    case 'CAROUSEL_PLACEMENT_LIST':
      return (
        <CarouselPlacementListInput
          id={id}
          field={field}
          value={value}
          disabled={disabled}
          invalid={invalid}
          onChange={onChange}
        />
      );
    case 'ENUM':
      return (
        <EnumSelectInput
          id={id}
          enumName={field.enumName}
          value={value}
          disabled={disabled}
          invalid={invalid}
          onChange={onChange}
        />
      );
    default:
      return null;
  }
};

interface FieldGroup {
  group?: string;
  fields: SectionConfigFieldMeta[];
}

/** 같은 상위 묶음의 연속된 필드를 묶습니다. 필드 순서는 그대로 유지합니다. */
const groupFields = (fields: SectionConfigFieldMeta[]): FieldGroup[] =>
  fields.reduce<FieldGroup[]>((groups, field) => {
    const last = groups[groups.length - 1];
    const group = field.parentGroup ?? field.group;
    if (last && last.group === group) {
      last.fields.push(field);
    } else {
      groups.push({group, fields: [field]});
    }
    return groups;
  }, []);

const groupNestedFields = (fields: SectionConfigFieldMeta[]): FieldGroup[] =>
  fields.reduce<FieldGroup[]>((groups, field) => {
    const last = groups[groups.length - 1];
    if (last && last.group === field.group) last.fields.push(field);
    else groups.push({group: field.group, fields: [field]});
    return groups;
  }, []);

interface SectionConfigEditorProps {
  sectionKey: string;
  sectionType: SectionType;
  /** 스크린리더 안내용 섹션 표시명 */
  label: string;
  config?: ScreenSectionLayoutConfig | null;
  error?: SectionConfigError;
  editable: boolean;
  onChange: (config: ScreenSectionLayoutConfig) => void;
}

/**
 * 섹션 설정 입력 폼.
 *
 * 섹션 타입별 설정 정의(SECTION_CONFIGS)로 설정 타입을 고르고, 선택한 타입의 fields로 입력란을 구성합니다.
 * 고를 설정 타입이 하나뿐이고 입력 필드도 없으면(EMPTY) 아무것도 그리지 않습니다.
 */
const SectionConfigEditor: React.FC<SectionConfigEditorProps> = ({
                                                                   sectionKey,
                                                                   sectionType,
                                                                   label,
                                                                   config,
                                                                   error,
                                                                   editable,
                                                                   onChange
                                                                 }) => {
  const configs = getSectionConfigs(sectionType);
  const selectedType = config?.type ?? configs[0]?.type;
  const configMeta = findConfigMeta(sectionType, selectedType);
  const hasFields = (configMeta?.fields.length ?? 0) > 0;

  if (configs.length === 0 || (configs.length === 1 && configMeta && !hasFields && !error)) {
    return null;
  }

  // 알 수 없는 설정 타입이 저장되어 있으면 잘못된 값을 만들지 않도록 편집을 막고 서버 값을 그대로 유지합니다.
  const isUnsupported = !configMeta;
  const disabled = !editable || isUnsupported;

  return (
    <div className="section-row__field section-config" onClick={(event) => event.stopPropagation()}>
      <span className="item-card__label">설정</span>

      {configs.length > 1 && (
        <select
          className="form-select form-select-sm section-config__type"
          value={selectedType}
          disabled={!editable}
          aria-label={`${label} 섹션 설정 타입`}
          onChange={(event) => {
            const next = findConfigMeta(sectionType, event.target.value);
            if (next) onChange(buildDefaultConfig(next));
          }}
        >
          {!configMeta && selectedType && <option value={selectedType}>{selectedType}</option>}
          {configs.map((option) => (
            <option key={option.type} value={option.type}>
              {option.label}
            </option>
          ))}
        </select>
      )}

      {isUnsupported && (
        <div className="small text-warning-emphasis">
          <i className="bi bi-exclamation-triangle me-1"/>
          어드민에서 아직 지원하지 않는 설정이 포함되어 있어 편집할 수 없습니다. 저장 시 기존 값이 그대로 유지됩니다.
        </div>
      )}

      {configMeta && !isUnsupported && hasFields && (
        <div className={configMeta.guide ? "section-config__with-guide" : undefined}>
          <div className="section-config__fields">
            {groupFields(configMeta.fields).map(({group, fields}, index) => {
              const renderRows = (rowFields: SectionConfigFieldMeta[]) => rowFields.map((field) => {
                const id = `config-${sectionKey}-${field.name}`;
                return (
                  <div
                    key={field.name}
                    className={field.valueType === 'CAROUSEL_PLACEMENT_LIST'
                      ? 'section-config__field section-config__field--wide'
                      : 'section-config__field'}
                  >
                    <label className="small" htmlFor={id} title={field.name}>
                      {field.label}
                      {field.isRequired && <span className="text-danger ms-1">*</span>}
                    </label>
                    <div className="section-config__control">
                      <ConfigFieldInput
                        id={id}
                        field={field}
                        value={config?.[field.name]}
                        disabled={disabled}
                        invalid={error?.field === field.name}
                        onChange={(value) => onChange({
                          ...(config ?? {type: configMeta.type}),
                          type: configMeta.type,
                          [field.name]: value,
                        })}
                      />
                      {field.description && (
                        <span className="form-text">{field.description}</span>
                      )}
                    </div>
                  </div>
                );
              });
              const nestedGroups = groupNestedFields(fields.filter((field) => field.parentGroup));
              const rows = renderRows(fields.filter((field) => !field.parentGroup));
              const nestedContent = nestedGroups.map((nestedGroup, nestedIndex) => (
                <fieldset
                  key={`nested-${nestedIndex}`}
                  className="section-config__group section-config__group--nested"
                >
                  <legend className="section-config__group-title">{nestedGroup.group}</legend>
                  {renderRows(nestedGroup.fields)}
                </fieldset>
              ));
              return group ? (
                <fieldset key={`group-${index}`} className="section-config__group">
                  <legend className="section-config__group-title">{group}</legend>
                  {rows}
                  {nestedContent}
                </fieldset>
              ) : (
                <React.Fragment key={`group-${index}`}>{rows}</React.Fragment>
              );
            })}
          </div>
          {configMeta.guide && (
            <aside className="section-config__guide small" aria-label={configMeta.guide.title}>
              <div className="fw-semibold">{configMeta.guide.title}</div>
              {configMeta.guide.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {configMeta.guide.examples?.map(({label, items, note, vertical, containerLabel}) => (
                <figure key={label} className="section-config__example">
                  <figcaption>{label}</figcaption>
                  <div className={containerLabel ? 'section-config__example-container' : undefined}>
                    {containerLabel && <div className="text-body-secondary mb-1">{containerLabel}</div>}
                    <ol
                      className={`section-config__example-items${vertical ? ' is-vertical' : ''}`}
                      role="list"
                    >
                      {items.map((item, index) => (
                        <li key={item}>
                          {index > 0 && <span aria-hidden="true">{vertical ? '↓' : '→'}</span>}
                          <span className="section-config__example-card">{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  {note && <p className="text-body-secondary">{note}</p>}
                </figure>
              ))}
            </aside>
          )}
        </div>
      )}

      {error && <div className="invalid-feedback d-block">{error.message}</div>}
    </div>
  );
};

export default SectionConfigEditor;
