import { createFileRoute } from "@tanstack/react-router";
import { Board } from "../Board";
export const Route = createFileRoute("/topics/$topicId")({ component: Topic });
function Topic() {
  const { topicId } = Route.useParams();
  return <Board key={topicId} topicId={Number(topicId)} />;
}
