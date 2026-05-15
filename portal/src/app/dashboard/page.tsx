import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { MountainView } from "./mountain";
import { LogoutButton } from "@/components/logout-button";
import {
  JOURNEY_STAGES,
  getStageStatus,
  getCurrentStage,
  type StageStatus,
} from "@/lib/stages";
import "./tracker.css";

export const metadata = { title: "Your journey — Founders Club" };

function titleCaseSlot(memberCode: string) {
  const [squad, pos] = memberCode.split("-");
  if (!squad || !pos) return memberCode;
  return `${squad.charAt(0)}${squad.slice(1).toLowerCase()}-${pos}`;
}

export default async function Dashboard() {
  const session = await getSession();
  if (!session || session.userType !== "girl") redirect("/login");

  const girl = await prisma.girl.findUnique({
    where: { id: session.userId },
    include: {
      slot: { include: { squad: true } },
      brand: true,
      dayProgress: true,
    },
  });
  if (!girl) redirect("/login");

  // If Day 0 is not done, send her through the onboarding flow first.
  const day0Done = girl.dayProgress.some(
    (p) => p.day === 0 && p.status === "COMPLETED"
  );
  if (!day0Done) redirect("/welcome");

  // Build stage states for the mountain
  const states: Record<number, StageStatus> = {};
  for (const s of JOURNEY_STAGES) {
    states[s] = getStageStatus(s, girl.dayProgress);
  }
  const currentStage = getCurrentStage(girl.dayProgress);
  // currentStage can be -1 if every stage is complete — clamp to 6 so the
  // mountain still highlights the summit.
  const focused = currentStage === -1 ? 6 : currentStage;

  const completedStages = JOURNEY_STAGES.filter(
    (s) => states[s] === "completed"
  ).length;

  const paddedId = String(girl.displayId).padStart(3, "0");
  const slotLabel = titleCaseSlot(girl.slot.memberCode);

  return (
    <div className="tracker-shell">
      <div className="tracker-frame">
        {/* Top bar — charcoal, cream wordmark, ID pill on right */}
        <div className="topbar">
          <div className="wordmark">
            Founders <i>Club</i>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div className="id-pill">
              ID {paddedId} · {slotLabel} · {girl.firstName}
            </div>
            <LogoutButton />
          </div>
        </div>

        <div className="dashboard-body" data-state="visible">
          <div className="dashboard-top">
            <div className="left">
              <p className="dashboard-eyebrow">Your founder journey</p>
              <h1 className="dashboard-title">
                Six stages to <i>launch</i>
              </h1>
            </div>
            <div className="right" aria-hidden>
              <span className="progress-blurb">
                <b>
                  {completedStages} of {JOURNEY_STAGES.length}
                </b>{" "}
                stage{completedStages === 1 ? "" : "s"} done
              </span>
            </div>
          </div>

          <MountainView states={states} currentStage={focused} />

          {girl.brand?.name ? (
            <div className="snap" style={{ marginTop: 32 }}>
              <div className="snap-mark">
                {girl.brand.name.charAt(0).toUpperCase()}
              </div>
              <div className="snap-body">
                <div className="snap-eyebrow">Your brand</div>
                <div className="snap-name">{girl.brand.name}</div>
                {girl.brand.description && (
                  <div className="snap-tag">{girl.brand.description}</div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
