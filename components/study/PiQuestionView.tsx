"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { PiQuestionDetail } from "@/lib/study/pi-types";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function PiQuestionView({ question }: { question: PiQuestionDetail }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  return (
    <div>
      <p className="text-lg leading-relaxed font-semibold text-pretty text-foreground">
        {question.question_text}
      </p>

      <ul className="mt-6 flex flex-col gap-2.5">
        {question.choices.map((choice, index) => {
          const selected = picked === choice.id;
          const correct = revealed && choice.is_correct;
          const wrong = revealed && selected && !choice.is_correct;
          return (
            <li key={choice.id}>
              <button
                type="button"
                onClick={() => setPicked(choice.id)}
                aria-pressed={selected}
                className={cn(
                  "flex w-full items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left text-sm transition-[border-color,background-color,transform] duration-150 active:scale-[0.98]",
                  correct && "border-primary bg-primary/10",
                  wrong && "border-destructive/50 bg-destructive/10",
                  !correct && !wrong && selected && "border-primary/50 bg-primary/5 font-semibold",
                  !correct && !wrong && !selected && "border-border/60 bg-muted hover:border-primary/30",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold",
                    correct || selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-muted-foreground",
                  )}
                >
                  {choice.label || LETTERS[index] || index + 1}
                </span>
                <span className="text-foreground">{choice.text}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-6">
        <Button type="button" variant="secondary" onClick={() => setRevealed((value) => !value)}>
          {revealed ? "Hide answer" : "Show answer"}
        </Button>
      </div>

      {revealed ? (
        <div className="mt-5 rounded-2xl bg-muted px-5 py-4">
          <p className="text-xs font-semibold tracking-wide uppercase text-primary">
            {picked
              ? question.choices.find((choice) => choice.id === picked)?.is_correct
                ? "You got it"
                : "Not quite"
              : "Answer"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-foreground">
            {(() => {
              const index = question.choices.findIndex((choice) => choice.is_correct);
              if (index < 0) return "No correct answer is stored for this question.";
              const choice = question.choices[index];
              return `${choice.label || LETTERS[index] || index + 1}. ${choice.text}`;
            })()}
          </p>
          {question.rationale ? (
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {question.rationale}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
