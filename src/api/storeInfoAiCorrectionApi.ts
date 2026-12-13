import {ApiResponse, PaginatedResponse} from '@/types/api';
import {StoreInfoAiCorrection, StoreInfoAiCorrectionSearchParams} from '@/types/storeInfoAiCorrection';
import {apiGet, apiGetPaginated, apiPost} from './apiHelpers';

export default {
  /** 보정 기록 목록 (최신순). 커서를 쓰는 동안 status/storeId/size를 바꾸지 않습니다. */
  getCorrections: async (
    {status, storeId}: StoreInfoAiCorrectionSearchParams,
    cursor: string | null = null,
    size = 20
  ): Promise<ApiResponse<PaginatedResponse<StoreInfoAiCorrection>>> => {
    const params: Record<string, string> = {};
    if (status) params.status = status;
    if (storeId) params.storeId = storeId;
    return apiGetPaginated<StoreInfoAiCorrection>('/v1/store-info-ai-corrections', {cursor, size}, params);
  },

  getCorrection: async (correctionId: string): Promise<ApiResponse<StoreInfoAiCorrection>> => {
    return apiGet<StoreInfoAiCorrection>(`/v1/store-info-ai-correction/${correctionId}`);
  },

  /** 제안을 가게 정보에 반영합니다. 되돌릴 수 없습니다. 에러 처리는 호출부에서 합니다. */
  apply: async (correctionId: string): Promise<ApiResponse<StoreInfoAiCorrection>> => {
    return apiPost<StoreInfoAiCorrection>(
      `/v1/store-info-ai-correction/${correctionId}/apply`, undefined, {suppressToast: true}
    );
  },

  /** 제안을 반영하지 않기로 처리합니다. 되돌릴 수 없습니다. 에러 처리는 호출부에서 합니다. */
  dismiss: async (correctionId: string): Promise<ApiResponse<StoreInfoAiCorrection>> => {
    return apiPost<StoreInfoAiCorrection>(
      `/v1/store-info-ai-correction/${correctionId}/dismiss`, undefined, {suppressToast: true}
    );
  },
};
