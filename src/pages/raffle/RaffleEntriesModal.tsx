import {useCallback} from 'react';
import {Modal} from 'react-bootstrap';
import raffleApi from '@/api/raffleApi';
import DataTable from '@/components/common/DataTable';
import EmptyState from '@/components/common/EmptyState';
import RelativeTime from '@/components/common/RelativeTime';
import useCursorPagination from '@/hooks/useCursorPagination';
import {PointBalanceUser} from '@/types/point';
import {Raffle, RAFFLE_ENTRY_OWNER_TYPE_LABELS, RaffleEntry} from '@/types/raffle';
import {formatDateTime} from '@/utils/dateUtils';

const PAGE_SIZE = 20;

interface RaffleEntriesModalProps {
  /** 응모 내역을 볼 응모 대상. null이면 닫힙니다. */
  raffle: Raffle | null;
  onHide: () => void;
  /** 유저 이름 클릭 시 호출됩니다. (탈퇴 유저는 userId가 없어 호출되지 않음) */
  onUserClick: (user: PointBalanceUser) => void;
}

/**
 * 응모 내역 (응모권 발급 이력) 모달
 *
 * 발급 최신순 고정이며 더보기로 다음 페이지를 조회합니다.
 * 유저 계정이면 유저 정보를, 그 외(사장님 계정 등)는 계정 타입과 ownerId를 표시합니다.
 */
const RaffleEntriesModal = ({raffle, onHide, onUserClick}: RaffleEntriesModalProps) => {
  const ticket = raffle?.ticket ?? null;
  const raffleId = raffle?.raffleId ?? null;

  const fetchEntries = useCallback(
    (cursor: string | null) =>
      ticket && raffleId ? raffleApi.getRaffleEntries(ticket, raffleId, cursor, PAGE_SIZE) : null,
    [ticket, raffleId]
  );

  const {
    items: entries,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    refresh,
    loadMore,
  } = useCursorPagination<RaffleEntry>({
    fetcher: fetchEntries,
    enabled: Boolean(ticket && raffleId),
    deps: [ticket, raffleId],
    errorMessage: '응모 내역을 불러오지 못했습니다.',
  });

  const isInitialLoading = isLoading && !isLoadingMore;

  const renderOwner = (entry: RaffleEntry) => {
    const {user} = entry;
    if (!user) {
      return <span className="font-monospace">{entry.ownerId}</span>;
    }
    // 탈퇴 유저는 userId가 null이므로 ownerId로 상세 링크를 만들지 않고 이름만 표시합니다.
    const canOpen = user.userId !== null && user.userId !== undefined;
    return (
      <>
        {canOpen ? (
          <button
            type="button"
            className="btn btn-link p-0 fw-semibold text-start text-decoration-none"
            onClick={() => onUserClick({...user, userId: String(user.userId)})}
          >
            {user.name}
          </button>
        ) : (
          <span className="fw-semibold text-body-secondary">{user.name}</span>
        )}
        <div className="small text-body-secondary font-monospace">
          {canOpen ? user.userId : '탈퇴 또는 없는 유저'}
        </div>
      </>
    );
  };

  return (
    <Modal show={!!raffle} onHide={onHide} size="lg" centered scrollable className="app-modal" fullscreen="md-down">
      <Modal.Header closeButton>
        <Modal.Title as="h2" className="text-truncate">
          응모 내역{raffle && ` · ${raffle.title}`}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="small text-body-secondary">
            {entries.length > 0 ? `${entries.length.toLocaleString()}건${hasMore ? '+' : ''} · 최신순` : '최신순'}
          </span>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={refresh} disabled={isLoading}>
            {isInitialLoading ? (
              <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"/>
            ) : (
              <i className="bi bi-arrow-clockwise me-1"/>
            )}
            새로고침
          </button>
        </div>

        {error && (
          <div className="alert alert-danger d-flex justify-content-between align-items-center py-2" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={refresh}>
              다시 시도
            </button>
          </div>
        )}

        {isInitialLoading && entries.length === 0 && (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">응모 내역 불러오는 중</span>
            </div>
          </div>
        )}

        {!isLoading && !error && entries.length === 0 && (
          <EmptyState icon="bi-ticket-perforated" title="응모 내역이 없습니다" description="아직 응모한 계정이 없습니다."/>
        )}

        {entries.length > 0 && (
          <DataTable>
            <thead>
            <tr>
              <th>응모자</th>
              <th>계정 타입</th>
              <th>응모 시각</th>
              <th className="text-end">발급 ID</th>
            </tr>
            </thead>
            <tbody>
            {entries.map((entry) => (
              <tr key={entry.entryId}>
                <td>{renderOwner(entry)}</td>
                <td className="text-nowrap">
                  {RAFFLE_ENTRY_OWNER_TYPE_LABELS[entry.ownerType] ?? entry.ownerType}
                  {entry.user?.socialType && (
                    <div className="small text-body-secondary">{entry.user.socialType}</div>
                  )}
                </td>
                <td className="small text-nowrap">
                  <div>{formatDateTime(entry.createdAt)}</div>
                  <div className="text-body-secondary"><RelativeTime date={entry.createdAt}/></div>
                </td>
                <td className="text-end small text-body-secondary font-monospace">#{entry.entryId}</td>
              </tr>
            ))}
            </tbody>
          </DataTable>
        )}

        {hasMore && entries.length > 0 && (
          <div className="text-center mt-3">
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={loadMore} disabled={isLoading}>
              {isLoadingMore && <span className="spinner-border spinner-border-sm me-1" aria-hidden="true"/>}
              더보기
            </button>
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default RaffleEntriesModal;
