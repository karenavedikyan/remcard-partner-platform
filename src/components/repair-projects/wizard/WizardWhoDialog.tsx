"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { RtButton } from "@/components/repair-projects/RtButton";
import { RtDialog } from "@/components/repair-projects/RtDialog";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RepairProjectSeesFieldset } from "@/components/repair-projects/team/RepairProjectSeesFieldset";
import {
  RepairProjectWhoRecipientFieldset,
  type RepairProjectWhoRecipientChoice,
} from "@/components/repair-projects/team/RepairProjectWhoRecipientFieldset";
import { seesForRecipientChoice } from "@/lib/repair-projects/sees-logic";
import { useRecipientSeesState } from "@/lib/repair-projects/use-recipient-sees-state";
import type { RepairProjectMemberSees } from "@/lib/repair-projects/team-types";
import { usePartnerSearch } from "@/lib/repair-projects/usePartnerSearch";
import type { PartnerSearchResult } from "@/lib/types";
import {
  applyWizardWhoSave,
  personKeyFromAssignee,
  WIZARD_LEAD_KEY,
  WIZARD_WHO_LINK_NAME_REQUIRED,
  WIZARD_WHO_SELECT_RECIPIENT,
  wizardWhoSaveFeedback,
  type WizardWhoSaveFeedback,
  wizPeopleFromAssignees,
  wizPeopleWithStaff,
  wizWhoKeyForWork,
  type WizardTeamPerson,
} from "@/lib/repair-projects/wizard-assignment-logic";
import { useRepairProjectStaffList } from "@/lib/repair-projects/useRepairProjectStaffList";
import type {
  RepairNavigatorStage,
  WizardWorkAssignee,
} from "@/lib/repair-projects/wizard-types";

export type WizardWhoDialogTarget =
  | { mode: "stage"; stageId: string }
  | { mode: "person"; person: WizardTeamPerson | "new-link" };

export type WizardWhoDialogProps = {
  open: boolean;
  stages: RepairNavigatorStage[];
  works: Set<string>;
  assignees: Record<string, WizardWorkAssignee>;
  assigneeSees: Record<string, RepairProjectMemberSees>;
  target: WizardWhoDialogTarget | null;
  onClose: () => void;
  onSave: (
    next: Record<string, WizardWorkAssignee>,
    nextSees: Record<string, RepairProjectMemberSees>,
    opts?: WizardWhoSaveFeedback,
  ) => void;
};

type StageGroup = { stage: RepairNavigatorStage; workIds: string[] };

function stageGroups(stages: RepairNavigatorStage[], works: Set<string>): StageGroup[] {
  return stages
    .map((stage) => ({
      stage,
      workIds: stage.works.filter((w) => works.has(w.id)).map((w) => w.id),
    }))
    .filter((g) => g.workIds.length > 0);
}

function initialRecipient(
  target: WizardWhoDialogTarget | null,
  here: StageGroup | undefined,
  assignees: Record<string, WizardWorkAssignee>,
): RepairProjectWhoRecipientChoice {
  if (!target) return { kind: "self" };
  if (target.mode === "person") {
    if (target.person === "new-link") return { kind: "link" };
    return { kind: "person", personKey: target.person.key };
  }
  if (!here) return { kind: "self" };
  const whoSet = [...new Set(here.workIds.map((id) => wizWhoKeyForWork(id, assignees)))];
  if (whoSet.length === 1) {
    const only = whoSet[0]!;
    if (only === WIZARD_LEAD_KEY) return { kind: "self" };
    if (only.startsWith("e:")) {
      return { kind: "employee", employeePublicId: only.slice(2) };
    }
    const person = wizPeopleFromAssignees(assignees).find((p) => p.key === only);
    if (person) {
      if (person.kind === "employee") {
        return { kind: "employee", employeePublicId: person.employeePublicId };
      }
      return { kind: "person", personKey: person.key };
    }
    return { kind: "link" };
  }
  return { kind: "self" };
}

export function WizardWhoDialog({
  open,
  stages,
  works,
  assignees,
  assigneeSees,
  target,
  onClose,
  onSave,
}: WizardWhoDialogProps) {
  const linkNameRef = useRef<HTMLInputElement>(null);
  const groups = useMemo(() => stageGroups(stages, works), [stages, works]);
  const here =
    target?.mode === "stage" ? groups.find((g) => g.stage.id === target.stageId) : undefined;
  const personTarget = target?.mode === "person" ? target.person : null;

  const [recipient, setRecipient] = useState<RepairProjectWhoRecipientChoice>({ kind: "self" });
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [moreOpen, setMoreOpen] = useState(false);
  const [linkName, setLinkName] = useState("");
  const [partnerQuery, setPartnerQuery] = useState("");
  const [partnerPick, setPartnerPick] = useState<PartnerSearchResult | null>(null);
  const [whoErr, setWhoErr] = useState(false);
  const [formError, setFormError] = useState("");
  const partnerHits = usePartnerSearch(recipient.kind === "find", partnerQuery);
  const { staff } = useRepairProjectStaffList(open);

  const people = useMemo(
    () => wizPeopleWithStaff(assignees, staff),
    [assignees, staff],
  );

  const personIsExternalLink = useMemo(() => {
    const linkKeys = new Set(people.filter((p) => p.kind === "link").map((p) => p.key));
    return (personKey: string) => linkKeys.has(personKey);
  }, [people]);

  const resolvedSees = useMemo(
    () =>
      seesForRecipientChoice(recipient, {
        savedByPersonKey: assigneeSees,
        personIsExternalLink,
      }),
    [recipient, assigneeSees, personIsExternalLink],
  );

  const dialogResetKey =
    target?.mode === "stage"
      ? `stage:${target.stageId}`
      : target?.mode === "person"
        ? target.person === "new-link"
          ? "person:new-link"
          : `person:${target.person.key}`
        : "";

  const { sees, setSees, showSeesBlock, onUserEditSees } = useRecipientSeesState(
    open,
    resolvedSees,
    dialogResetKey,
  );

  const whoFormResetKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      whoFormResetKeyRef.current = null;
      return;
    }
    if (whoFormResetKeyRef.current === dialogResetKey) return;
    whoFormResetKeyRef.current = dialogResetKey;

    const startRecipient = initialRecipient(target, here, assignees);
    setRecipient(startRecipient);
    setWhoErr(false);
    setFormError("");
    setLinkName("");
    setPartnerQuery("");
    setPartnerPick(null);
    setMoreOpen(false);
    if (here) {
      setChecked(new Set(here.workIds));
    } else if (personTarget && personTarget !== "new-link") {
      const personKey = personTarget.key;
      const ids = new Set<string>();
      for (const g of groups) {
        for (const workId of g.workIds) {
          if (wizWhoKeyForWork(workId, assignees) === personKey) ids.add(workId);
        }
      }
      setChecked(ids);
    } else {
      setChecked(new Set());
    }
  }, [open, dialogResetKey, target, here, assignees, groups, personTarget]);

  const title = (() => {
    if (!target) return "";
    if (target.mode === "stage" && here) return `Кто делает: ${here.stage.title}`;
    if (target.mode === "person") {
      if (target.person === "new-link") return "Внешний мастер";
      return `Что поручить: ${target.person.name}`;
    }
    return "";
  })();

  const resolveAssignee = (): WizardWorkAssignee | typeof WIZARD_LEAD_KEY | null => {
    if (recipient.kind === "self") return WIZARD_LEAD_KEY;
    if (recipient.kind === "link") {
      const name = linkName.trim();
      if (!name) return null;
      return { kind: "link", displayName: name };
    }
    if (recipient.kind === "find") {
      if (!partnerPick) return null;
      return {
        kind: "partner",
        partnerPublicId: partnerPick.id,
        name: partnerPick.displayName,
        city: partnerPick.city,
      };
    }
    if (recipient.kind === "employee") {
      const row = staff.find((s) => s.employeePublicId === recipient.employeePublicId);
      if (!row) return null;
      return {
        kind: "employee",
        employeePublicId: row.employeePublicId,
        name: row.name,
        roleLabel: row.roleLabel,
      };
    }
    if (recipient.kind === "person") {
      const person = people.find((p) => p.key === recipient.personKey);
      if (!person) return null;
      if (person.kind === "link") return { kind: "link", displayName: person.name };
      if (person.kind === "employee") {
        return {
          kind: "employee",
          employeePublicId: person.employeePublicId,
          name: person.name,
          roleLabel: person.roleLabel,
        };
      }
      return {
        kind: "partner",
        partnerPublicId: person.partnerPublicId,
        name: person.name,
        city: person.city,
      };
    }
    return null;
  };

  const toggleWork = (workId: string, on: boolean) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (on) next.add(workId);
      else next.delete(workId);
      return next;
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    if (recipient.kind === "link" && !linkName.trim()) {
      setFormError(WIZARD_WHO_LINK_NAME_REQUIRED);
      linkNameRef.current?.focus();
      return;
    }
    const assignee = resolveAssignee();
    if (assignee === null) {
      setWhoErr(true);
      setFormError(WIZARD_WHO_SELECT_RECIPIENT);
      return;
    }
    if (recipient.kind === "link") {
      const nm = linkName.trim();
      if (people.some((p) => p.name.toLowerCase() === nm.toLowerCase())) {
        setFormError("Такой человек уже есть в списке. Выберите его выше или назовите иначе.");
        linkNameRef.current?.focus();
        return;
      }
    }
    if (!checked.size && (target?.mode === "stage" || recipient.kind === "link")) {
      setFormError("Отметьте, что поручаете.");
      return;
    }

    const primaryWorkIds = new Set<string>();
    if (here) {
      for (const id of here.workIds) primaryWorkIds.add(id);
    } else {
      for (const g of groups) {
        for (const id of g.workIds) primaryWorkIds.add(id);
      }
    }

    const next = applyWizardWhoSave(assignees, {
      assignee,
      checked,
      primaryWorkIds,
    });

    let nextSees = { ...assigneeSees };
    if (assignee !== WIZARD_LEAD_KEY && showSeesBlock) {
      nextSees = { ...nextSees, [personKeyFromAssignee(assignee)]: sees };
    }

    setWhoErr(false);
    onSave(next, nextSees, wizardWhoSaveFeedback(assignee, stages, works, next));
    onClose();
  };

  const restGroups = here ? groups.filter((g) => g.stage.id !== here.stage.id) : [];

  return (
    <RtDialog open={open} title={title} onClose={onClose} testId="role-dialog">
      <form
        className="stack rt-dialog rt-assign rt-wwho"
        data-testid="rt-wiz-who-form"
        onSubmit={submit}
      >
        <RepairProjectWhoRecipientFieldset
          variant="wizard"
          showMe={Boolean(here)}
          people={people}
          value={recipient}
          onChange={(v) => {
            setRecipient(v);
            setWhoErr(false);
          }}
          whoErr={whoErr}
          linkName={linkName}
          onLinkNameChange={setLinkName}
          linkNameRef={linkNameRef}
          partnerQuery={partnerQuery}
          onPartnerQueryChange={setPartnerQuery}
          partnerHits={partnerHits}
          partnerPick={partnerPick}
          onPartnerPick={setPartnerPick}
        />

        <fieldset className="rt-assign-block">
          <legend>Что поручаете</legend>
          {here ? (
            <>
              <WorkGroup group={here} checked={checked} onToggle={toggleWork} />
              {restGroups.length ? (
                <details
                  className="rt-wwho-more"
                  data-testid="rt-wwho-more"
                  open={moreOpen}
                  onToggle={(e) => setMoreOpen((e.target as HTMLDetailsElement).open)}
                >
                  <summary>
                    <RtIconByName name="plus" /> Ещё этапы этому же исполнителю
                  </summary>
                  {restGroups.map((g) => (
                    <WorkGroup key={g.stage.id} group={g} checked={checked} onToggle={toggleWork} />
                  ))}
                </details>
              ) : null}
            </>
          ) : (
            groups.map((g) => (
              <WorkGroup key={g.stage.id} group={g} checked={checked} onToggle={toggleWork} />
            ))
          )}
        </fieldset>

        {showSeesBlock ? (
          <RepairProjectSeesFieldset
            value={sees}
            onChange={setSees}
            onUserEdit={onUserEditSees}
          />
        ) : null}

        <p className="rt-assign-note">
          <RtIconByName name="send" />
          <span>
            Сотруднику поручение придёт в кабинет. Для внешнего мастера сразу появится ссылка —
            её можно скопировать или отправить.
          </span>
        </p>

        {formError ? (
          <p className="field-error" role="alert">
            {formError}
          </p>
        ) : null}

        <div className="rt-dialog-foot">
          <RtButton type="button" variant="ghost" onClick={onClose}>
            Отмена
          </RtButton>
          <RtButton type="submit" variant="primary" data-testid="rt-wiz-who-save">
            <RtIconByName name="user-check" />
            <span className="rt-wwho-go">Поручить</span>
            <span className="rt-wwho-golink">Поручить и получить ссылку</span>
          </RtButton>
        </div>
      </form>
    </RtDialog>
  );
}

function WorkGroup({
  group,
  checked,
  onToggle,
}: {
  group: StageGroup;
  checked: Set<string>;
  onToggle: (workId: string, on: boolean) => void;
}) {
  return (
    <div className="rt-wwho-g" data-testid="rt-wwho-stage">
      <p className="rt-atasks-sub">{group.stage.title}</p>
      <div className="rt-works">
        {group.stage.works
          .filter((w) => group.workIds.includes(w.id))
          .map((w) => {
            const on = checked.has(w.id);
            return (
              <label key={w.id} className="rt-work">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) => onToggle(w.id, e.target.checked)}
                />
                <span>{w.name}</span>
              </label>
            );
          })}
      </div>
    </div>
  );
}