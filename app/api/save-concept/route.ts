import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase";

type SaveConceptRequest = {
  subject: string;
  concept: string;
  masteryLevel: string;
  overviewGist: string;
  deepDiveGist: string[];
  strongAreas: string[];
  weakAreas: string[];
  nextSteps: string[];
  notes: string;
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as SaveConceptRequest;
    const subject = body.subject?.toString().trim() ?? "";
    const concept = body.concept?.toString().trim() ?? "";

    if (!subject || !concept) {
      return NextResponse.json(
        { error: "subject and concept are required." },
        { status: 400 }
      );
    }

    const supabase = createClient();
    const { error } = await supabase.from("concepts").upsert(
      [
        {
          subject,
          concept,
          mastery_level: body.masteryLevel,
          overview_gist: body.overviewGist,
          deep_dive_gist: body.deepDiveGist,
          strong_areas: body.strongAreas,
          weak_areas: body.weakAreas,
          next_steps: body.nextSteps,
          notes: body.notes,
          last_updated: new Date().toISOString(),
        },
      ],
      { onConflict: "subject,concept" }
    );

    if (error) {
      return NextResponse.json(
        { error: "Failed to save concept data." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
