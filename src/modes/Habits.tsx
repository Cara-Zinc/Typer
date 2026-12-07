import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { useHabits } from "../state/HabitsContext";
import { TokenExchange } from "./habits/TokenExchange";
import { RewardShop } from "./habits/RewardShop";
import { Owned } from "./habits/Owned";
import { Redeemed } from "./habits/Redeemed";
import { SlotMachine } from "./habits/SlotMachine";
import { HabitsHelp } from "./habits/HabitsHelp";
import { HabitRoom } from "./Home";
import { useTodayStats } from "./home/useTodayStats";
import { formatDuration } from "../utils/date";

type Section = "overview" | "rewards" | "room";
type RewardView = "shop" | "slot" | "owned" | "redeemed";

const SECTIONS: Array<{ id: Section; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "rewards", label: "Rewards" },
  { id: "room", label: "Room" },
];

const REWARD_VIEWS: Array<{ id: RewardView; label: string }> = [
  { id: "shop", label: "Shop" },
  { id: "slot", label: "Slot" },
  { id: "owned", label: "Owned" },
  { id: "redeemed", label: "Redeemed" },
];

function TodayBriefing() {
  const stats = useTodayStats();
  const values = [
    { label: "Words", value: stats.words.toLocaleString() },
    { label: "Pages", value: stats.pages.toString() },
    { label: "Read time", value: formatDuration(stats.readSeconds) },
    { label: "Streak", value: `${stats.streak}d` },
    { label: "Earned", value: stats.tokensToday.toString() },
  ];

  return (
    <div className="habits-briefing" aria-label="Today's activity">
      <span className="habits-briefing-title">Today</span>
      {values.map((item) => (
        <div key={item.label}>
          <span>{item.label}</span>
          <strong>{stats.loaded ? item.value : "—"}</strong>
        </div>
      ))}
    </div>
  );
}

export function Habits({ isActive = true }: { isActive?: boolean }) {
  const { tokens, loaded } = useHabits();
  const [section, setSection] = useState<Section>("overview");
  const [rewardView, setRewardView] = useState<RewardView>("shop");
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div className="grow flex flex-col bg-white dark:bg-black text-black dark:text-white overflow-hidden">
      <div className="habits-header">
        <nav aria-label="Habits sections">
          {SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={section === item.id ? "is-active" : ""}
              aria-current={section === item.id ? "page" : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="habits-balance">
          <span>Balance</span>
          <strong>{loaded ? tokens : "—"}</strong>
        </div>
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          aria-label="Habits help and data"
          title="Habits help and data"
          className="habits-help-button"
        >
          <HelpCircle size={16} />
        </button>
      </div>

      <div className="grow flex flex-col min-h-0 overflow-hidden relative">
        <div className={`grow flex flex-col min-h-0 ${section === "overview" ? "" : "hidden"}`}>
          <TodayBriefing />
          <TokenExchange />
        </div>

        <div className={`grow flex flex-col min-h-0 ${section === "rewards" ? "" : "hidden"}`}>
          <div className="habit-context-switch" role="tablist" aria-label="Reward views">
            {REWARD_VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={rewardView === item.id}
                onClick={() => setRewardView(item.id)}
                className={rewardView === item.id ? "is-active" : ""}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className={`grow flex flex-col min-h-0 ${rewardView === "shop" ? "" : "hidden"}`}><RewardShop /></div>
          <div className={`grow flex flex-col min-h-0 ${rewardView === "slot" ? "" : "hidden"}`}><SlotMachine /></div>
          <div className={`grow flex flex-col min-h-0 ${rewardView === "owned" ? "" : "hidden"}`}><Owned /></div>
          <div className={`grow flex flex-col min-h-0 ${rewardView === "redeemed" ? "" : "hidden"}`}><Redeemed /></div>
        </div>

        <div className={`grow flex flex-col min-h-0 ${section === "room" ? "" : "hidden"}`}>
          <HabitRoom isActive={isActive && section === "room"} />
        </div>
      </div>

      {helpOpen && <HabitsHelp onClose={() => setHelpOpen(false)} />}
    </div>
  );
}
