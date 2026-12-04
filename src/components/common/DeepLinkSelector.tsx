import React, {useEffect, useId, useRef, useState} from 'react';
import {Badge, Form} from 'react-bootstrap';
import applicationApi, {AppScheme} from '@/api/applicationApi';
import {fillDeepLinkPath} from '@/utils/deepLinkUtils';
import useEnumOptions from '@/hooks/useEnumOptions';

const inAppBrowser = '/browser?url={{url}}';
const browserPrefix = '/browser?url=';

const getSelection = (value: string): {scheme: string; params: Record<string, string>} => {
  if (value.startsWith(browserPrefix)) {
    try {
      return {scheme: inAppBrowser, params: {url: decodeURIComponent(value.slice(browserPrefix.length))}};
    } catch {
      // 기존 주소를 직접 입력으로 복원한다.
    }
  }
  return {scheme: value ? 'custom' : '', params: {}};
};

interface DeepLinkSelectorProps {
  value: string;
  onChange: (value: string) => void;
  applicationType?: 'USER' | 'BOSS';
  label?: string;
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  showBrowserHelp?: boolean;
  className?: string;
}

const DeepLinkSelector: React.FC<DeepLinkSelectorProps> = ({
                                                             value,
                                                             onChange,
                                                             applicationType = 'USER',
                                                             label = '이동 경로',
                                                             required = false,
                                                             placeholder = '/home, /event 등',
                                                             helpText,
                                                             showBrowserHelp = true,
                                                             className = ''
                                                           }) => {
  const [schemes, setSchemes] = useState<AppScheme[]>([]);
  const {options: storeTypeOptions} = useEnumOptions('StoreType');
  const [selection, setSelection] = useState(() => getSelection(value));
  const {scheme: selectedScheme, params: schemeParams} = selection;
  const isCustomPath = selectedScheme === 'custom';
  const isBrowser = selectedScheme === inAppBrowser;
  const selectId = useId();
  const lastValueRef = useRef(value);

  const emitChange = (nextValue: string) => {
    lastValueRef.current = nextValue;
    onChange(nextValue);
  };

  // 저장된 주소는 직접 편집할 수 있도록 복원한다. 사용자 입력 중인 파라미터는 유지한다.
  useEffect(() => {
    if (value === lastValueRef.current) return;
    lastValueRef.current = value;
    setSelection(getSelection(value));
  }, [value]);

  // 스킴 목록 로드
  useEffect(() => {
    let active = true;
    const loadSchemes = async () => {
      const response = await applicationApi.getSchemes(applicationType);
      if (active) {
        setSchemes(response.ok ? response.data.contents : []);
      }
    };
    loadSchemes();

    return () => { active = false; };
  }, [applicationType]);

  // 선택된 스킴에서 플레이스홀더 추출
  const extractPlaceholders = (path: string): string[] => {
    const matches = path.match(/\{\{(\w+)\}\}/g);
    return matches ? matches.map(m => m.replace(/\{\{|\}\}/g, '')) : [];
  };

  // 스킴 선택 핸들러
  const handleSchemeSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const schemeValue = e.target.value;

    const params = Object.fromEntries(extractPlaceholders(schemeValue).map(param => [param, '']));
    setSelection({scheme: schemeValue, params});
    emitChange(schemeValue === 'custom' || Object.keys(params).length ? '' : schemeValue);
  };

  const handleParamChange = (param: string, paramValue: string) => {
    const params = {...schemeParams, [param]: paramValue};
    setSelection({scheme: selectedScheme, params});
    const allFilled = Object.values(params).every(v => v.trim() !== '');
    if (isBrowser) {
      const url = paramValue.trim();
      let valid = false;
      try {
        valid = /^https?:\/\//i.test(url) && Boolean(new URL(url).hostname);
      } catch {
        // URL을 완성할 때까지 저장할 주소를 비워 둔다.
      }
      emitChange(valid ? fillDeepLinkPath(selectedScheme, {url}) : '');
      return;
    }
    emitChange(allFilled ? fillDeepLinkPath(selectedScheme, params) : '');
  };

  return (
    <div className={className}>
      {label && (
        <Form.Label htmlFor={selectId} className="fw-semibold d-flex align-items-center">
          <i className="bi bi-link-45deg text-success me-2"></i>
          {label}
          {required && <span className="text-danger ms-1">*</span>}
        </Form.Label>
      )}

      {/* 스킴 선택 드롭다운 */}
      <Form.Select
        id={selectId}
        aria-describedby={showBrowserHelp ? `${selectId}-help` : undefined}
        value={selectedScheme}
        onChange={handleSchemeSelect}
        className="border-2 mb-2"
      >
        <option value="">경로를 선택하세요</option>
        <option value="custom">직접 입력</option>
        <option value={inAppBrowser}>인앱 브라우저</option>
        {schemes.filter(scheme => ![inAppBrowser, '/browser?url={{$URL}}'].includes(scheme.path)).map(scheme => (
          <option key={scheme.path} value={scheme.path}>
            {scheme.description}
          </option>
        ))}
      </Form.Select>
      {showBrowserHelp && (
        <Form.Text id={`${selectId}-help`} className="d-block mb-3">
          인앱 브라우저는 앱 안에서 링크를 엽니다.
        </Form.Text>
      )}

      {/* 선택된 스킴 정보 표시 */}
      {selectedScheme && !isCustomPath && !isBrowser && (
        <div className="bg-info-subtle border border-info rounded p-2 mb-2">
          <small className="text-info fw-medium">
            <i className="bi bi-code-square me-1"></i>
            스킴:
          </small>
          <code className="ms-2 text-info">{selectedScheme}</code>
        </div>
      )}

      {/* 선택된 스킴에 플레이스홀더가 있는 경우 */}
      {isBrowser && (
        <Form.Group controlId={`${selectId}-url`} className="mb-2">
          <Form.Label>대상 URL</Form.Label>
          <Form.Control
            type="url"
            placeholder="https://example.com"
            value={schemeParams.url ?? ''}
            onChange={e => handleParamChange('url', e.target.value)}
          />
        </Form.Group>
      )}

      {!isBrowser && selectedScheme && Object.keys(schemeParams).length > 0 && (
        <div className="border rounded p-3 bg-light mb-2">
          <div className="small fw-semibold text-secondary mb-2">
            <i className="bi bi-gear me-1"></i>
            파라미터 입력 (필수)
          </div>
          {Object.keys(schemeParams).map((param) => (
            <Form.Group key={param} className="mb-2">
              <Form.Label className="small mb-1">
                <Badge bg="secondary" className="me-1">{param}</Badge>
                {param === 'storeType' && (
                  <span className="text-muted ms-1" style={{fontSize: '0.75rem'}}>가게 유형</span>
                )}
              </Form.Label>

              {/* storeType인 경우 선택 드롭다운 */}
              {param === 'storeType' ? (
                <Form.Select
                  size="sm"
                  value={schemeParams[param]}
                  onChange={(e) => handleParamChange(param, e.target.value)}
                  className="border-2"
                >
                  <option value="">가게 유형을 선택하세요</option>
                  {storeTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Form.Select>
              ) : (
                <Form.Control
                  type="text"
                  size="sm"
                  placeholder={`${param} 값을 입력하세요`}
                  value={schemeParams[param]}
                  onChange={(e) => handleParamChange(param, e.target.value)}
                />
              )}
            </Form.Group>
          ))}
        </div>
      )}

      {/* 직접 입력 모드 */}
      {isCustomPath && (
        <Form.Control
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => emitChange(e.target.value)}
          className="border-2 mb-2"
        />
      )}

      {/* 최종 경로 미리보기 */}
      {value && (
        <div className="bg-success-subtle border border-success rounded p-2 mb-2">
          <small className="text-success fw-medium">
            <i className="bi bi-check-circle-fill me-1"></i>
            최종 경로:
          </small>
          <code className="ms-2 text-success">{value}</code>
        </div>
      )}

      {/* 도움말 텍스트 */}
      {helpText && (
        <Form.Text className="text-muted small">
          {!value && required && <span className="text-danger">* 필수 항목: </span>}
          {helpText}
        </Form.Text>
      )}
    </div>
  );
};

export default DeepLinkSelector;
