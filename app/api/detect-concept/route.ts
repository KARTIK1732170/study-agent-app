import { NextResponse } from "next/server";
import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

type DetectConceptRequest = {
  userMessage: string;
};

type DetectConceptResponse = {
  subject: string;
  concept: string;
};

const extractionPrompt = `Extract the subject and concept from the user message.
Return only valid JSON with two fields: subject and concept.
If the message is not about studying a concept, return subject: "" and concept: "".

Example output:
{"subject":"Physics","concept":"Newton's laws"}

Respond with only JSON. Do not add any extra text.`;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as DetectConceptRequest;
    const userMessage = body?.userMessage?.toString().trim() ?? "";

    if (!userMessage) {
      return NextResponse.json(
        { error: "The request body must include a non-empty userMessage." },
        { status: 400 }
      );
    }

    const prompt = `${extractionPrompt}\n\nUser message:\n${userMessage}`;

    const result = await generateText({
      model: anthropic("claude-sonnet-4-5"),
      prompt,
    });

    const text = result.text.trim();
    let parsed: DetectConceptResponse = { subject: "", concept: "" };

    try {
      parsed = JSON.parse(text);
    } catch {
      // fallback to empty result on invalid parse
    }

    if (typeof parsed.subject !== "string") parsed.subject = "";
    if (typeof parsed.concept !== "string") parsed.concept = "";

    return NextResponse.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
