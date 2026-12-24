import type { MaterialIcons } from '@expo/vector-icons';
import { isAdministrativeRequestGroup } from '@/constants/requests';
import type { RequestGroup, SubRequest } from '@/lib/api';
import {
  canRateWork,
  canClientRespond,
  canCommentRequest,
  canConfirmWork,
  canDeleteRequests,
  canRejectRequest,
  headCannotManage,
} from '@/lib/request-permissions';

export type RequestUserRole =
  | 'client'
  | 'admin-worker'
  | 'department-head'
  | 'executor'
  | 'manager';

export interface ActionItem {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onClick: () => void;
  variant: 'default' | 'destructive' | 'primary';
}

export interface GetActionsParams {
  request: RequestGroup;
  subRequest?: SubRequest | null;
  userRole: RequestUserRole;
  userServiceCategoryId?: number;
  userId?: number;
  isExecutorLeader?: boolean;
  onShare: () => void;
  onStartTask?: (id: number) => void;
  onCompleteTask?: (subReq: SubRequest) => void;
  onReject?: (subReq: SubRequest) => void;
  onDelete?: (subReq: SubRequest) => void;
  onAssignExecutor?: (subReq: SubRequest) => void;
  onChangeExecutors?: (subReq: SubRequest) => void;
  onRedirect?: (subReq: SubRequest) => void;
  onRateRequest?: (subReq: SubRequest) => void;
  onRateClient?: () => void;
  onToggleLongTerm?: (
    requestId: number,
    requestGroupId: number,
    currentStatus: boolean
  ) => void;
  onAdminCompleteGroup?: () => void;
  onAdminAcceptGroup?: () => void;
  onAdminRejectGroup?: () => void;
  onStaffStartGroup?: (subReq: SubRequest) => void;
  /** «Взять в работу» — администратор закрепляет Техника/Клининг заявку за собой. */
  onAdminTakeGroup?: () => void;
  /** «Подтвердить выполнение» — Администратор передаёт выполненные работы Клиенту. */
  onAdminConfirmWork?: () => void;
  /** Автор заявки принимает результат. */
  onClientConfirm?: () => void;
  /** Автор заявки возвращает её на доработку с замечаниями. */
  onClientRemark?: () => void;
  onEditRequestGroup?: () => void;
  onOpenComments?: () => void;
}

const STAFF_COMPLETE_SUB_STATUSES = ['in_progress', 'awaiting_assignment', 'assigned'];

/** Статусы, из которых офис-менеджер может взять подзаявку в работу без исполнителя. */
const STAFF_START_SUB_STATUSES = ['in_progress', 'awaiting_assignment'];

/** У подзаявки есть назначенные исполнители. */
function hasAssignedExecutors(subRequest: SubRequest): boolean {
  return (subRequest.executors?.length ?? 0) > 0 || !!subRequest.executor;
}

/**
 * Подзаявку закрывает сотрудник (админ / офис-менеджер). Из «Исполнения» — только
 * когда исполнитель не назначен: такую заявку ведёт сам сотрудник, закрыть её
 * больше некому.
 */
export function isStaffCompletableSubRequest(subRequest: SubRequest): boolean {
  if (STAFF_COMPLETE_SUB_STATUSES.includes(subRequest.status)) return true;
  return subRequest.status === 'execution' && !hasAssignedExecutors(subRequest);
}

/**
 * Техника/Клининг заявка ждёт решения администратора: взять в работу или передать
 * офис-менеджеру. До этого решения других действий по обработке у него нет.
 */
function isAwaitingAdminRouting(
  request: RequestGroup,
  userRole: RequestUserRole,
  isAdministrative: boolean
): boolean {
  return (
    userRole === 'admin-worker' &&
    !isAdministrative &&
    request.status === 'in_progress' &&
    !request.taken_by_admin_id
  );
}

/** Подзаявки, которые можно закрыть без назначения (группа не в финальном статусе). */
function canStaffCompleteWithoutAssignment(request: RequestGroup): boolean {
  if (['completed', 'rejected', 'cancelled'].includes(request.status)) {
    return false;
  }
  return (request.requests ?? []).some(isStaffCompletableSubRequest);
}

export function getRequestActions(params: GetActionsParams): ActionItem[] {
  const {
    request,
    subRequest,
    userRole,
    userId,
    isExecutorLeader,
    onShare,
    onStartTask,
    onCompleteTask,
    onReject,
    onDelete,
    onAssignExecutor,
    onChangeExecutors,
    onRedirect,
    onRateRequest,
    onRateClient,
    onToggleLongTerm,
    onAdminCompleteGroup,
    onAdminAcceptGroup,
    onAdminRejectGroup,
    onStaffStartGroup,
    onAdminTakeGroup,
    onAdminConfirmWork,
    onClientConfirm,
    onClientRemark,
    onEditRequestGroup,
    onOpenComments,
  } = params;

  const actions: ActionItem[] = [];
  const isSub = !!subRequest;
  /** Административную заявку ведёт офис-менеджер; администратор только наблюдает. */
  const isAdministrative = isAdministrativeRequestGroup(request);
  const awaitingAdminRouting = isAwaitingAdminRouting(request, userRole, isAdministrative);

  const shareRoles: RequestUserRole[] = [
    'client',
    'executor',
    'manager',
    'department-head',
    'admin-worker',
  ];
  if (shareRoles.includes(userRole)) {
    actions.push({
      icon: 'share',
      label: 'Поделиться ссылкой',
      onClick: onShare,
      variant: 'default',
    });
  }

  if (onOpenComments) {
    actions.push({
      icon: 'chat-bubble-outline',
      label: canCommentRequest(userRole, userId, request) ? 'Комментировать' : 'Комментарии',
      onClick: onOpenComments,
      variant: 'default',
    });
  }

  // Выполненная заявка ждёт автора: закрыть её вместо него другие роли не могут.
  if (canClientRespond(userId, request)) {
    if (onClientConfirm) {
      actions.push({
        icon: 'check-circle',
        label: 'Подтвердить',
        onClick: onClientConfirm,
        variant: 'primary',
      });
    }
    if (onClientRemark) {
      actions.push({
        icon: 'rate-review',
        label: 'Есть замечания',
        onClick: onClientRemark,
        variant: 'default',
      });
    }
  }

  if (userRole === 'client') {
    if (isSub && subRequest) {
      // Оценка необязательна и доступна после закрытия заявки.
      if (subRequest.status === 'completed' && canRateWork(request) && onRateRequest) {
        actions.push({
          icon: 'star',
          label: subRequest.rating ? 'Изменить оценку' : 'Оценить работу',
          onClick: () => onRateRequest(subRequest),
          variant: 'primary',
        });
      }
    }
  }

  if (userRole === 'executor' && isSub && subRequest && isExecutorLeader) {
    if (subRequest.status === 'assigned' && onStartTask) {
      actions.push({
        icon: 'play-arrow',
        label: 'Начать задачу',
        onClick: () => onStartTask(subRequest.id),
        variant: 'primary',
      });
    }
    if (subRequest.status === 'execution' && onCompleteTask) {
      actions.push({
        icon: 'check-circle',
        label: 'Завершить задачу',
        onClick: () => onCompleteTask(subRequest),
        variant: 'primary',
      });
    }
    if (
      (subRequest.status === 'assigned' || subRequest.status === 'execution') &&
      onReject
    ) {
      actions.push({
        icon: 'cancel',
        label: 'Отклонить',
        onClick: () => onReject(subRequest),
        variant: 'destructive',
      });
    }
    if (subRequest.status !== 'completed' && onRedirect) {
      actions.push({
        icon: 'arrow-forward',
        label: 'Перенаправить к другой категории',
        onClick: () => onRedirect(subRequest),
        variant: 'default',
      });
    }
    if (
      request.status === 'completed' &&
      request.client?.role === 'client' &&
      onRateClient
    ) {
      actions.push({
        icon: 'star',
        label: 'Оценить клиента',
        onClick: onRateClient,
        variant: 'default',
      });
    }
  }

  if (userRole === 'manager') {
    if (isSub && subRequest?.status === 'completed' && canRateWork(request) && onRateRequest) {
      actions.push({
        icon: 'star',
        label: subRequest.rating ? 'Изменить оценку' : 'Оценить работу',
        onClick: () => onRateRequest(subRequest),
        variant: 'primary',
      });
    }
    // Удалять заявки может только Руководитель платформы — логически, с записью в журнале.
    const deleteTarget = isSub && subRequest ? subRequest : request.requests?.[0];
    if (onDelete && deleteTarget && canDeleteRequests(userRole)) {
      actions.push({
        icon: 'delete',
        label: 'Удалить заявку',
        onClick: () => onDelete(deleteTarget),
        variant: 'destructive',
      });
    }
    if (
      request.status !== 'completed' &&
      onEditRequestGroup
    ) {
      actions.push({
        icon: 'edit',
        label: 'Редактировать заявку',
        onClick: onEditRequestGroup,
        variant: 'primary',
      });
    }
  }

  if (userRole === 'department-head' && isSub && subRequest && !headCannotManage(userRole, request)) {
    if (
      isAdministrative &&
      onStaffStartGroup &&
      STAFF_START_SUB_STATUSES.includes(subRequest.status)
    ) {
      actions.push({
        icon: 'play-arrow',
        label: 'Взять в работу',
        onClick: () => onStaffStartGroup(subRequest),
        variant: 'primary',
      });
    }

    if (onAdminCompleteGroup && canStaffCompleteWithoutAssignment(request)) {
      actions.push({
        icon: 'done-all',
        label: isAdministrative ? 'Завершить заявку' : 'Завершить без назначения',
        onClick: onAdminCompleteGroup,
        variant: 'primary',
      });
    }

    // Административную заявку офис-менеджер ведёт сам, исполнитель не назначается.
    if (!isAdministrative && subRequest.status === 'awaiting_assignment' && onAssignExecutor) {
      actions.push({
        icon: 'person-add',
        label: 'Назначить исполнителей',
        onClick: () => onAssignExecutor(subRequest),
        variant: 'primary',
      });
    }
    if (
      !isAdministrative &&
      subRequest.status !== 'in_progress' &&
      subRequest.status !== 'awaiting_assignment' &&
      subRequest.status !== 'completed' &&
      onChangeExecutors
    ) {
      actions.push({
        icon: 'person-add',
        label: 'Изменить исполнителей',
        onClick: () => onChangeExecutors(subRequest),
        variant: 'primary',
      });
    }
  }

  if (userRole === 'admin-worker' && isSub && subRequest) {
    // Административную заявку администратор не подтверждает, не отклоняет,
    // не завершает и не редактирует — она закреплена за офис-менеджером.
    const canProcessGroup = request.status === 'in_progress' && !isAdministrative;

    if (onAdminConfirmWork && canConfirmWork(userRole, request)) {
      actions.push({
        icon: 'check-circle',
        label: 'Подтвердить выполнение',
        onClick: onAdminConfirmWork,
        variant: 'primary',
      });
    }

    if (onAdminTakeGroup && canProcessGroup && !request.taken_by_admin_id) {
      actions.push({
        icon: 'play-arrow',
        label: 'Взять в работу',
        onClick: onAdminTakeGroup,
        variant: 'primary',
      });
    }

    if (onAdminAcceptGroup && canProcessGroup && !request.taken_by_admin_id) {
      actions.push({
        icon: 'playlist-add-check',
        label: 'Передать или назначить',
        onClick: onAdminAcceptGroup,
        variant: 'primary',
      });
    }

    // Отклонить можно только новую заявку до первоначального подтверждения.
    if (onAdminRejectGroup && canProcessGroup && canRejectRequest(userRole, request)) {
      actions.push({
        icon: 'cancel',
        label: 'Отклонить заявку',
        onClick: onAdminRejectGroup,
        variant: 'destructive',
      });
    }

    if (
      !isAdministrative &&
      !awaitingAdminRouting &&
      onAdminCompleteGroup &&
      canStaffCompleteWithoutAssignment(request)
    ) {
      actions.push({
        icon: 'done-all',
        label: 'Завершить без назначения',
        onClick: onAdminCompleteGroup,
        variant: 'primary',
      });
    }

    if (subRequest.status === 'completed' && canRateWork(request) && onRateRequest) {
      actions.push({
        icon: 'star',
        label: subRequest.rating ? 'Изменить оценку' : 'Оценить работу',
        onClick: () => onRateRequest(subRequest),
        variant: 'primary',
      });
    }
    if (
      onToggleLongTerm &&
      ['in_progress', 'execution', 'awaiting_assignment', 'assigned'].includes(
        subRequest.status
      ) &&
      request.request_type !== 'recurring'
    ) {
      actions.push({
        icon: 'schedule',
        label: subRequest.is_long_term
          ? 'Снять с долгосрочных'
          : 'Пометить как долгосрочную',
        onClick: () =>
          onToggleLongTerm(
            subRequest.id,
            request.id,
            subRequest.is_long_term ?? false
          ),
        variant: 'default',
      });
    }
    if (
      !isAdministrative &&
      request.status !== 'completed' &&
      onEditRequestGroup
    ) {
      actions.push({
        icon: 'edit',
        label: 'Редактировать заявку',
        onClick: onEditRequestGroup,
        variant: 'primary',
      });
    }
  } else if (userRole === 'admin-worker' && !isSub) {
    if (request.status === 'completed' && onRateClient) {
      actions.push({
        icon: 'star',
        label: 'Оценить клиента',
        onClick: onRateClient,
        variant: 'default',
      });
    }
  }

  return actions;
}

export type PrimaryActionKey =
  | 'take'
  | 'accept'
  | 'start'
  | 'complete'
  | 'confirm-work'
  | 'client-confirm'
  | 'client-remark'
  | 'share';

export interface PrimaryActionItem {
  key: PrimaryActionKey;
  label: string;
  variant: 'primary' | 'default';
  onClick: () => void;
}

/**
 * Ключевые действия для нижнего блока карточки заявки:
 * Принять / Завершить / Поделиться заявкой.
 */
export function getRequestPrimaryActions(params: GetActionsParams): PrimaryActionItem[] {
  const {
    request,
    subRequest,
    userRole,
    isExecutorLeader,
    onShare,
    onCompleteTask,
    onAdminCompleteGroup,
    onAdminAcceptGroup,
    onStaffStartGroup,
    onAdminTakeGroup,
    onAdminConfirmWork,
    onClientConfirm,
    onClientRemark,
    userId,
  } = params;

  const actions: PrimaryActionItem[] = [];
  const shareRoles: RequestUserRole[] = [
    'client',
    'executor',
    'manager',
    'department-head',
    'admin-worker',
  ];
  const isAdministrative = isAdministrativeRequestGroup(request);

  // Техника/Клининг у администратора: либо ведёт сам, либо передаёт офис-менеджеру.
  const awaitingAdminRouting = isAwaitingAdminRouting(request, userRole, isAdministrative);
  const adminCanRoute = awaitingAdminRouting && !!subRequest;

  if (adminCanRoute && onAdminTakeGroup) {
    actions.push({
      key: 'take',
      label: 'Взять в работу',
      variant: 'primary',
      onClick: onAdminTakeGroup,
    });
  }

  if (adminCanRoute && onAdminAcceptGroup) {
    actions.push({
      key: 'accept',
      label: 'Передать или назначить',
      variant: adminCanRoute && onAdminTakeGroup ? 'default' : 'primary',
      onClick: onAdminAcceptGroup,
    });
  }

  if (onAdminConfirmWork && subRequest && canConfirmWork(userRole, request)) {
    actions.push({
      key: 'confirm-work',
      label: 'Подтвердить выполнение',
      variant: 'primary',
      onClick: onAdminConfirmWork,
    });
  }

  if (canClientRespond(userId, request)) {
    if (onClientConfirm) {
      actions.push({
        key: 'client-confirm',
        label: 'Подтвердить',
        variant: 'primary',
        onClick: onClientConfirm,
      });
    }
    if (onClientRemark) {
      actions.push({
        key: 'client-remark',
        label: 'Есть замечания',
        variant: 'default',
        onClick: onClientRemark,
      });
    }
  }

  if (
    userRole === 'executor' &&
    subRequest &&
    isExecutorLeader &&
    subRequest.status === 'execution' &&
    onCompleteTask
  ) {
    actions.push({
      key: 'complete',
      label: 'Завершить',
      variant: 'primary',
      onClick: () => onCompleteTask(subRequest),
    });
  }

  if (
    userRole === 'department-head' &&
    !headCannotManage(userRole, request) &&
    isAdministrative &&
    subRequest &&
    onStaffStartGroup &&
    STAFF_START_SUB_STATUSES.includes(subRequest.status)
  ) {
    actions.push({
      key: 'start',
      label: 'Взять в работу',
      variant: 'primary',
      onClick: () => onStaffStartGroup(subRequest),
    });
  }

  if (
    (userRole === 'department-head' ||
      (userRole === 'admin-worker' && !isAdministrative)) &&
    !headCannotManage(userRole, request) &&
    !awaitingAdminRouting &&
    onAdminCompleteGroup &&
    canStaffCompleteWithoutAssignment(request)
  ) {
    actions.push({
      key: 'complete',
      label: 'Завершить',
      variant: 'primary',
      onClick: onAdminCompleteGroup,
    });
  }

  if (shareRoles.includes(userRole)) {
    actions.push({
      key: 'share',
      label: 'Поделиться заявкой',
      variant: 'default',
      onClick: onShare,
    });
  }

  return actions;
}
