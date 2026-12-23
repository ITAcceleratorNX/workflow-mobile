import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { ConfirmAction } from '@/components/organizations/confirm-action';
import { OrganizationButton } from '@/components/organizations/organization-button';
import { OrganizationGlyph } from '@/components/organizations/organization-glyph';
import { OrganizationNotice } from '@/components/organizations/organization-notice';
import { OrganizationSegments } from '@/components/organizations/organization-segments';
import { OrganizationSheet } from '@/components/organizations/organization-sheet';
import type { RequestFailure } from '@/lib/api-errors';
import { officesApi } from '@/lib/offices-api';
import { archiveConsequences, asSentence, officeTitle, placeTaken, restoreConsequences } from '@/lib/offices/texts';
import type { ManagedOffice, OfficeBoard } from '@/lib/offices/types';
import type { OfficeUsage } from '@/lib/organizations/types';

import { ActiveOfficeCard, ArchivedOfficeCard } from './office-cards';
import { EmptyArchive, EmptyPanel } from './office-empty';
import { OfficeUsageCounter } from './office-usage-counter';
import { useOffices } from './offices-provider';

const TABS = [
  { value: 'active', label: 'Активные БЦ' },
  { value: 'archived', label: 'Архив' },
] as const;
type OfficesTab = (typeof TABS)[number]['value'];

/** Вопрос в шторке и счётчик, с которым его задали: список под ней может обновиться. */
type OfficeQuestion = { kind: 'archive' | 'restore'; office: ManagedOffice; usage: OfficeUsage };

/** Действующие БЦ, архив и лимит организации. */
export function OfficeList({ board: { active, archived, usage, refusal } }: { board: OfficeBoard }) {
  const router = useRouter();
  const { failed: outdated, refresh, thenRefresh, outcome, setOutcome } = useOffices();
  const [tab, setTab] = useState<OfficesTab>('active');
  const [openedId, setOpenedId] = useState<number | null>(null);
  const [question, setQuestion] = useState<OfficeQuestion | null>(null);

  const show = (next: OfficesTab) => {
    setOutcome(null);
    setTab(next);
  };
  const ask = (kind: OfficeQuestion['kind'], office: ManagedOffice) => {
    setOutcome(null);
    setQuestion({ kind, office, usage });
  };
  const close = () => setQuestion(null);
  const open = (pathname: '/admin-worker/office/[id]' | '/admin-worker/office/[id]/rooms', { id }: ManagedOffice) => {
    setOutcome(null);
    router.push({ pathname, params: { id } });
  };

  /** БЦ показывает вкладка, куда он перешёл. */
  const showArchived = () => {
    close();
    setTab('archived');
  };
  const showRestored = ({ id }: ManagedOffice) => {
    close();
    setOpenedId(id);
    setTab('active');
  };
  const explainRestoreRefusal = (office: ManagedOffice, { code, error }: RequestFailure) => {
    if (code === 'OFFICE_LIMIT_REACHED') {
      close();
      setOutcome({ failed: placeTaken(office.name, error) });
    }
    void refresh();
  };

  const isArchive = tab === 'archived';
  const failedText = typeof outcome === 'object' ? outcome?.failed : undefined;
  // В архиве причина нужна, только если есть что восстанавливать и её ещё не назвал отказ.
  const reason = refusal && !(isArchive && (!archived.length || failedText)) ? asSentence(refusal.message) : '';

  return (
    <>
      <OfficeUsageCounter usage={usage} />
      <OrganizationSegments kind="tabs" accessibilityLabel="Списки БЦ" options={TABS} value={tab} onChange={show} />

      {outdated ? (
        <OrganizationNotice tone="failed">
          Не удалось обновить список, на экране прежние данные.{' '}
          <Text accessibilityRole="button" onPress={refresh} style={{ textDecorationLine: 'underline' }}>
            Повторить
          </Text>
        </OrganizationNotice>
      ) : null}
      {failedText ? <OrganizationNotice tone="failed">{failedText}</OrganizationNotice> : null}
      {reason ? <OrganizationNotice tone="limit">{reason}</OrganizationNotice> : null}
      {outcome === 'added' ? (
        <OrganizationNotice tone="added">
          Категории Администрация, Клининг и Техника уже добавлены. Теперь можно настроить локации, кабинеты и переговорные.
        </OrganizationNotice>
      ) : null}

      {isArchive ? (
        archived.length ? (
          archived.map((office) => (
            <ArchivedOfficeCard key={office.id} office={office} onRestore={refusal ? undefined : () => ask('restore', office)} />
          ))
        ) : (
          <EmptyArchive />
        )
      ) : (
        <>
          {active.length ? (
            active.map((office) => (
              <ActiveOfficeCard
                key={office.id}
                office={office}
                open={office.id === openedId}
                onToggle={() => setOpenedId(office.id === openedId ? null : office.id)}
                onChange={() => open('/admin-worker/office/[id]', office)}
                onRooms={() => open('/admin-worker/office/[id]/rooms', office)}
                onArchive={() => ask('archive', office)}
              />
            ))
          ) : (
            <EmptyPanel title="БЦ ещё не добавлены" text="Добавьте первый офис, чтобы настроить локации, кабинеты и переговорные." />
          )}
          <OrganizationButton
            title="Добавить офис"
            icon={(color) => <OrganizationGlyph name="plus" color={color} />}
            disabled={refusal !== null}
            onPress={() => {
              setOutcome(null);
              router.push('/admin-worker/office/create');
            }}
            style={{ minHeight: 48, gap: 7 }}
          />
        </>
      )}

      {question?.kind === 'archive' ? (
        <OrganizationSheet title={`Перенести ${officeTitle(question.office.name)} в архив?`} onClose={close}>
          <ConfirmAction
            text={archiveConsequences(question.usage)}
            label="В архив"
            savingLabel="Перенос…"
            failed="Не удалось перенести БЦ в архив. Повторите попытку."
            send={async () => thenRefresh(await officesApi.archive(question.office.id))}
            onDone={showArchived}
            onRefused={refresh}
            onCancel={close}
          />
        </OrganizationSheet>
      ) : null}
      {question?.kind === 'restore' ? (
        <OrganizationSheet title={`Восстановить ${officeTitle(question.office.name)}?`} onClose={close}>
          <ConfirmAction
            text={restoreConsequences(question.usage)}
            label="Восстановить"
            savingLabel="Восстановление…"
            failed="Не удалось восстановить БЦ. Он остался в архиве. Повторите попытку."
            send={async () => thenRefresh(await officesApi.restore(question.office.id))}
            onDone={showRestored}
            onRefused={(failure) => explainRestoreRefusal(question.office, failure)}
            onCancel={close}
          />
        </OrganizationSheet>
      ) : null}
    </>
  );
}
