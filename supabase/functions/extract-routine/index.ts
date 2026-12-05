// supabase/functions/extract-routine/index.ts
// Deploy:  supabase functions deploy extract-routine
// Secret:  supabase secrets set GEMINI_API_KEY=your_key
// Free key: https://aistudio.google.com/apikey

const GEMINI_KEY = Deno.env.get("GEMINI_API_KEY")!;
const MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";

const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

const PROMPT = `Extract this class timetable image into JSON.
Rules:
- The timetable may be a grid (days as columns or rows, time slots as the other axis). Read it carefully.
- One entry per class per day. If a class spans several slots, use the first slot's start and the last slot's end.
- "day" must be a full English day name.
- Times must be 24-hour "HH:mm".
- Use null for room, teacher or end_time if not shown. Never guess missing information.
- Skip breaks, lunch and empty cells.`;

const schema = {
  type: "OBJECT",
  properties: {
    semester: { type: "STRING", nullable: true },
    classes: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          day: { type: "STRING", enum: DAYS },
          start_time: { type: "STRING" },
          end_time: { type: "STRING", nullable: true },
          subject: { type: "STRING" },
          room: { type: "STRING", nullable: true },
          teacher: { type: "STRING", nullable: true },
        },
        required: ["day", "start_time", "subject"],
      },
    },
  },
  required: ["classes"],
};

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    if (!GEMINI_KEY) return json({ error: "GEMINI_API_KEY is not configured" }, 500);

    const { imageBase64, mimeType = "image/jpeg" } = await req.json();
    if (!imageBase64) return json({ error: "imageBase64 required" }, 400);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY },
        body: JSON.stringify({
          contents: [{
            parts: [
              { inline_data: { mime_type: mimeType, data: imageBase64 } },
              { text: PROMPT },
            ],
          }],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
            responseSchema: schema,
          },
        }),
      },
    );

    if (!res.ok) return json({ error: "LLM error", detail: await res.text() }, 502);

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());

    // Validate and clean
    const classes = (parsed.classes ?? [])
      .filter((c: any) => DAYS.includes(c.day) && TIME_RE.test(c.start_time) && c.subject)
      .map((c: any) => ({
        day: c.day,
        start_time: c.start_time,
        end_time: c.end_time && TIME_RE.test(c.end_time) ? c.end_time : null,
        subject: String(c.subject).trim(),
        room: c.room ?? null,
        teacher: c.teacher ?? null,
      }));

    return json({ semester: parsed.semester ?? null, classes });
  } catch (e) {
    return json({ error: "Could not read timetable", detail: String(e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
