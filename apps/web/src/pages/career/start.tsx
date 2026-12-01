// Career › start (spec §5, mockup PickIdol): pick an idol of the Sabung Idol world or create your own, then the career
// begins as a copy of the current setup. Only in the Career world; one career at a time.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "../../components/PageHeader";
import { PickIdol } from "../../components/career/PickIdol";
import { currentWorld } from "../../data/world";

export const Route = createFileRoute("/career/start")({ component: CareerStart });

function CareerStart() {
  const navigate = useNavigate();
  if (currentWorld() !== "career") return <p className="text-text-secondary">Switch to the Career world (top of the page) to start a career.</p>;
  return (
    <div className="space-y-8">
      <PageHeader tag="New career" title="Your idol, your season" note="She plays the whole Sabung season; every match of hers is a Sabung Deck game against the AI." />
      <PickIdol onStarted={() => navigate({ to: "/" })} />
    </div>
  );
}
