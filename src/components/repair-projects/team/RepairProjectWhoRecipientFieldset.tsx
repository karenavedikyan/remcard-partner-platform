"use client";

import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import { RtButton } from "@/components/repair-projects/RtButton";
import { memberInitials, whoAccessHint } from "@/lib/repair-projects/team-logic";
import type { PartnerSearchResult } from "@/lib/types";
import type { WizardTeamPerson } from "@/lib/repair-projects/wizard-assignment-logic";
import { whoSubLabel } from "@/lib/repair-projects/wizard-assignment-logic";
import { staffRowSubLabel } from "@/lib/repair-projects/staff-logic";
import type { RepairProjectStaffRow } from "@/lib/repair-projects/staff-types";
import type { RepairProjectTeamMemberRow } from "@/lib/repair-projects/team-types";

export type RepairProjectWhoRecipientChoice =
  | { kind: "member"; memberId: string }
  | { kind: "employee"; employeePublicId: string }
  | { kind: "person"; personKey: string }
  | { kind: "self" }
  | { kind: "link" }
  | { kind: "find" };

type ProjectAssignProps = {
  variant: "project-assign";
  executors: RepairProjectTeamMemberRow[];
  curWhoForWork?: (workKey: string) => string | null;
  workKey?: string;
  onWorkerLink?: (memberId: string) => void;
};

type WizardProps = {
  variant: "wizard";
  showMe: boolean;
  people: WizardTeamPerson[];
};

type SharedProps = {
  staffCandidates?: RepairProjectStaffRow[];
  value: RepairProjectWhoRecipientChoice;
  onChange: (value: RepairProjectWhoRecipientChoice) => void;
  whoErr?: boolean;
  linkName: string;
  onLinkNameChange: (value: string) => void;
  linkDupErr?: boolean;
  linkNameRef?: React.Ref<HTMLInputElement>;
  linkErrMessage?: string;
  partnerQuery: string;
  onPartnerQueryChange: (value: string) => void;
  partnerHits: PartnerSearchResult[];
  partnerPick: PartnerSearchResult | null;
  onPartnerPick: (partner: PartnerSearchResult | null) => void;
  radioName?: string;
};

export type RepairProjectWhoRecipientFieldsetProps = SharedProps &
  (ProjectAssignProps | WizardProps);

export function RepairProjectWhoRecipientFieldset(props: RepairProjectWhoRecipientFieldsetProps) {
  const {
    staffCandidates = [],
    value,
    onChange,
    whoErr,
    linkName,
    onLinkNameChange,
    linkDupErr,
    linkNameRef,
    linkErrMessage,
    partnerQuery,
    onPartnerQueryChange,
    partnerHits,
    partnerPick,
    onPartnerPick,
    radioName = "who",
  } = props;

  const selectedMember = value.kind === "member" ? value.memberId : null;
  const selectedEmployee = value.kind === "employee" ? value.employeePublicId : null;
  const selectedPerson = value.kind === "person" ? value.personKey : null;

  return (
    <>
      <fieldset className="rt-assign-block">
        <legend>Кому</legend>
        <div
          className={`rt-who-list${whoErr ? " is-err" : ""}`}
          data-rt-who-list
          data-work={props.variant === "project-assign" ? props.workKey : undefined}
        >
          {props.variant === "wizard" && props.showMe ? (
            <label className={`rt-who${value.kind === "self" ? " is-cur" : ""}`}>
              <input
                type="radio"
                name={radioName}
                value={RepairProjectWhoRecipientFieldset_SELF}
                data-testid="rt-who-me"
                checked={value.kind === "self"}
                onChange={() => onChange({ kind: "self" })}
              />
              <span className="rt-ava">
                <RtIconByName name="user" />
              </span>
              <span className="rt-who-main">
                <strong>Я сам</strong>
                <small>Работа остаётся за вами</small>
              </span>
            </label>
          ) : null}

          {props.variant === "project-assign"
            ? props.executors.map((m) => {
                const cur =
                  props.curWhoForWork && props.workKey
                    ? props.curWhoForWork(props.workKey)
                    : null;
                const isCur = cur === m.id;
                const selected = selectedMember === m.id;
                return (
                  <ExecutorWhoRow
                    key={m.id}
                    m={m}
                    isCur={isCur}
                    selected={selected}
                    radioName={radioName}
                    onSelect={() => onChange({ kind: "member", memberId: m.id })}
                    onWorkerLink={props.onWorkerLink}
                  />
                );
              })
            : null}

          {staffCandidates.map((row) => {
            const selected = selectedEmployee === row.employeePublicId;
            return (
              <label key={row.employeePublicId} className={`rt-who${selected ? " is-cur" : ""}`}>
                <input
                  type="radio"
                  name={radioName}
                  value={row.employeePublicId}
                  data-testid="rt-who-employee"
                  checked={selected}
                  onChange={() => onChange({ kind: "employee", employeePublicId: row.employeePublicId })}
                />
                <span className="rt-ava">{memberInitials(row.name)}</span>
                <span className="rt-who-main">
                  <strong>{row.name}</strong>
                  <small>{staffRowSubLabel(row)}</small>
                </span>
              </label>
            );
          })}

          {props.variant === "wizard"
            ? props.people.map((m) => {
                const selected = selectedPerson === m.key;
                return (
                  <label
                    key={m.key}
                    className={`rt-who${selected ? " is-cur" : ""}`}
                    {...(m.kind === "link" ? { "data-ext": "" } : {})}
                  >
                    <input
                      type="radio"
                      name={radioName}
                      value={m.key}
                      data-testid={m.kind === "employee" ? "rt-who-employee" : undefined}
                      checked={selected}
                      onChange={() => {
                        if (m.kind === "employee") {
                          onChange({
                            kind: "employee",
                            employeePublicId: m.employeePublicId,
                          });
                          return;
                        }
                        onChange({ kind: "person", personKey: m.key });
                      }}
                    />
                    <span className="rt-ava">{memberInitials(m.name)}</span>
                    <span className="rt-who-main">
                      <strong>{m.name}</strong>
                      <small>{whoSubLabel(m)}</small>
                    </span>
                  </label>
                );
              })
            : null}

          <LinkMasterWhoOption
            variant={props.variant}
            radioName={radioName}
            checked={value.kind === "link"}
            onSelect={() => onChange({ kind: "link" })}
          />

          <label className="rt-who rt-who--alt">
            <input
              type="radio"
              name={radioName}
              value="__find"
              data-testid="rt-who-find"
              checked={value.kind === "find"}
              onChange={() => onChange({ kind: "find" })}
            />
            <span className="rt-ava">
              <RtIconByName name="search" />
            </span>
            <span className="rt-who-main">
              <strong>Найти партнёра</strong>
              <small>Поиск по партнёрам RemCard</small>
            </span>
          </label>
        </div>
        <label className="rt-who-link">
          <RtIconByName name="link" />
          <input
            ref={linkNameRef}
            name="linkname"
            placeholder="Имя мастера — например, Сергей, плиточник"
            aria-label="Имя мастера"
            autoComplete="off"
            value={linkName}
            onChange={(e) => onLinkNameChange(e.target.value)}
            aria-invalid={linkDupErr || undefined}
          />
        </label>
        {linkDupErr && linkErrMessage ? (
          <p className="field-error" role="alert" data-rt-link-err>
            {linkErrMessage}
          </p>
        ) : null}
        {value.kind === "find" ? (
          <div className="stack" style={{ gap: "var(--s2)" }}>
            <input
              placeholder="Имя или город партнёра"
              aria-label="Поиск партнёра"
              value={partnerQuery}
              onChange={(e) => {
                onPartnerQueryChange(e.target.value);
                onPartnerPick(null);
              }}
            />
            {partnerHits.length ? (
              <div className="rt-who-list">
                {partnerHits.map((p) => (
                  <label key={p.id} className="rt-who">
                    <input
                      type="radio"
                      name="partner-pick"
                      checked={partnerPick?.id === p.id}
                      onChange={() => onPartnerPick(p)}
                    />
                    <span className="rt-ava">{memberInitials(p.displayName)}</span>
                    <span className="rt-who-main">
                      <strong>{p.displayName}</strong>
                      <small>{p.city ?? "RemCard"}</small>
                    </span>
                  </label>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </fieldset>
    </>
  );
}

const RepairProjectWhoRecipientFieldset_SELF = "__self__";

function LinkMasterWhoOption({
  variant,
  radioName,
  checked,
  onSelect,
}: {
  variant: "wizard" | "project-assign";
  radioName: string;
  checked: boolean;
  onSelect: () => void;
}) {
  const title = variant === "project-assign" ? "Мастер по ссылке" : "Внешний мастер";
  const sub =
    variant === "project-assign"
      ? "Без регистрации в RemCard"
      : "По ссылке, без регистрации";
  return (
    <label className="rt-who rt-who--alt">
      <input
        type="radio"
        name={radioName}
        value="__link"
        data-testid="rt-who-link"
        checked={checked}
        onChange={onSelect}
      />
      <span className="rt-ava">
        <RtIconByName name="link" />
      </span>
      <span className="rt-who-main">
        <strong>{title}</strong>
        <small>{sub}</small>
      </span>
    </label>
  );
}

function ExecutorWhoRow({
  m,
  isCur,
  selected,
  radioName,
  onSelect,
  onWorkerLink,
}: {
  m: RepairProjectTeamMemberRow;
  isCur: boolean;
  selected: boolean;
  radioName: string;
  onSelect: () => void;
  onWorkerLink?: (memberId: string) => void;
}) {
  return (
    <div className="rt-who-row">
      <label className={`rt-who${isCur ? " is-cur" : ""}`}>
        <input type="radio" name={radioName} value={m.id} checked={selected} onChange={onSelect} />
        <span className="rt-ava">{memberInitials(m.name)}</span>
        <span className="rt-who-main">
          <strong>{m.name}</strong>
          <small>
            {m.roleLabel ?? "Исполнитель"}
            {whoAccessHint(m)}
            {isCur ? <i className="rt-who-cur"> · отвечает сейчас</i> : null}
          </small>
        </span>
      </label>
      {m.access === "by_link" && onWorkerLink ? (
        <RtButton
          type="button"
          variant="ghost"
          className="rt-btn-sm"
          data-testid="rt-worker-link"
          onClick={() => onWorkerLink(m.id)}
        >
          <RtIconByName name="link" />
          Ссылка мастеру
        </RtButton>
      ) : null}
    </div>
  );
}