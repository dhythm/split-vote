import { createFileRoute } from "@tanstack/react-router";
import { Board } from "../Board";
export const Route = createFileRoute("/")({ component: () => <Board /> });
