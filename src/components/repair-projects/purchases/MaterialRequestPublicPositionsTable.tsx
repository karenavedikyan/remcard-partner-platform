"use client";

import { Fragment } from "react";
import { groupMaterialRequestPositions } from "@/components/repair-projects/purchases/material-request-reply-groups";
import type { MaterialRequestPublicSheetPosition } from "@/lib/repair-projects/purchase-types";

type Props = {
  positions: MaterialRequestPublicSheetPosition[];
  heading?: "h2" | "h3";
};

export function MaterialRequestPublicPositionsTable({ positions, heading = "h2" }: Props) {
  const groups = groupMaterialRequestPositions(positions);
  const Title = heading;
  return (
    <>
      <Title>Что просил специалист</Title>
      <table className="rt-req-table">
        <tbody>
          {groups.map((g) => (
            <Fragment key={g.title}>
              <tr className="rt-req-group">
                <td colSpan={2}>
                  <b>{g.title}</b>
                </td>
              </tr>
              {g.items.map((p) => (
                <tr key={p.key ?? p.title}>
                  <td>{p.title}</td>
                  <td>{p.qty ?? "—"}</td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </>
  );
}