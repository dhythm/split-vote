import { createFileRoute } from "@tanstack/react-router";
import { Board } from "../Board";
import { topicName } from "../api";
import { siteName, siteUrl } from "../site";

export const Route = createFileRoute("/topics/$topicId")({
  loader: ({ params }) =>
    /^\d+$/.test(params.topicId)
      ? topicName({ data: Number(params.topicId) })
      : null,
  head: ({ loaderData, params }) => {
    if (!loaderData) return {};
    const { stem, optionA, optionB } = loaderData;
    const title = (stem ? stem + "、" : "") + optionA + "？" + optionB + "？｜" + siteName;
    return {
      meta: [
        { title },
        { property: "og:title", content: title },
        { property: "og:url", content: siteUrl + "topics/" + params.topicId },
      ],
    };
  },
  component: Topic,
});
function Topic() {
  const { topicId } = Route.useParams();
  return <Board key={topicId} topicId={Number(topicId)} />;
}
