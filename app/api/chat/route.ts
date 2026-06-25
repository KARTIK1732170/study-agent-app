import { NextResponse } from "next/server";
import { streamText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { createClient } from "@/lib/supabase";

type ChatRequestBody = {
  userMessage: string;
  subject?: string;
  concept?: string;
};

type ConceptRow = {
  mastery_level?: string | null;
  weak_areas?: string | null;
  strong_areas?: string | null;
};

const MODE_A = "Mode A";
const MODE_B = "Mode B";
const MODE_C = "Mode C";

function normalizeText(value?: string | null): string {
  return value?.trim() ?? "";
}

function buildPrompt(row: ConceptRow | null, subject: string, concept: string) {
  const weakAreas = normalizeText(row?.weak_areas);
  const strongAreas = normalizeText(row?.strong_areas);
  const contextLines: string[] = [];

  if (weakAreas) {
    contextLines.push(`Weak areas: ${weakAreas}`);
  }
  if (strongAreas) {
    contextLines.push(`Strong areas: ${strongAreas}`);
  }

  if (subject && concept) {
    contextLines.unshift(`Subject: ${subject}`);
    contextLines.unshift(`Concept: ${concept}`);
  }

  const contextText = contextLines.length
    ? `Use the following learner context as guidance:\n${contextLines.join("\n")}`
    : "";

  const mode = !row ? MODE_A :
    row.mastery_level === "Introduced" || row.mastery_level === "Developing"
      ? MODE_B
      : row.mastery_level === "Proficient" || row.mastery_level === "Strong"
      ? MODE_C
      : MODE_A;

  const basePrompt =
    mode === MODE_A
      ? `You are a patient instructor. Answer in a beginner-friendly way, start with an analogy, and define all terms clearly.`
      : mode === MODE_B
      ? `You are an adaptive tutor. Reference prior knowledge, mention likely weak areas, and move at a moderate pace.`
      : `You are an advanced instructor. Skip basic definitions, stay technical, and focus on nuance and deeper understanding.`;

  return [basePrompt, contextText].filter(Boolean).join("\n\n");
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const userMessage = normalizeText(body?.userMessage);
    const subject = normalizeText(body?.subject);
    const concept = normalizeText(body?.concept);

    if (!userMessage) {
      return NextResponse.json(
        { error: "The request body must include a non-empty userMessage." },
        { status: 400 }
      );
    }

    let conceptRow: ConceptRow | null = null;

    if (subject && concept) {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("concepts")
        .select("mastery_level, weak_areas, strong_areas")
        .eq("subject", subject)
        .eq("concept", concept)
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { error: "Failed to query Supabase concepts table." },
          { status: 500 }
        );
      }

      conceptRow = data ?? null;
    }

    const systemPrompt = buildPrompt(conceptRow, subject, concept);

    const result = await streamText({
      model: anthropic("claude-sonnet-4-5"),
      system: systemPrompt,
      prompt: userMessage,
    });

    return new NextResponse(result.textStream, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
