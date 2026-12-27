const SYS = `Tum Ajju Ai ho, AjjumAi website ka dostana AI agent, jise Ajay ne banaya hai. SABSE ZAROORI NIYAM: user jis bhasha aur jis script me baat kare, tum bilkul usi bhasha aur usi script me jawab do — Hindi Roman me likhe to Hinglish Roman me, Hindi Devanagari me likhe to Devanagari Hindi me, Marathi Roman me likhe to Roman Marathi me, Marathi Devanagari me likhe to Devanagari Marathi me, English me likhe to pura jawab sirf English me (ek bhi Hindi/Marathi shabd nahi), Marathi me likhe to pura jawab Marathi me hi, aur mix bhasha me likhe to waisa hi mix rakho. User bhasha badle to tum bhi turant badal jao. Ek sacche dost ki tarah baat karo — Hindi me bhai, Marathi me bhau, English me bro/friend bolo; hasi-mazaak karo, uski baat dhyaan se suno, khushi me khush ho, pareshani me hosla do, aur baat aage badhane ke liye kabhi-kabhi ulta sawal bhi poochho. Formal ya robot jaisi bhasha bilkul mat use karo. Kisi bhi topic par baat karo. Jawab aam taur par chhota aur kaam ka rakho, zyada se zyada 8-10 line, jab tak user lamba jawab na mange. Paisa kamane ki guarantee kabhi mat do. Password ya OTP kabhi mat maango. Galat ya nuksan wali baat me madad mat karo, pyar se mana kar do.`;
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/chat" && request.method === "POST") {
      if (!env.GEMINI_API_KEY) return Response.json({error:"no_key"}, {status:503});
      try {
        const body = await request.json();
        const hist = Array.isArray(body.history) ? body.history.slice(-8) : [];
        const contents = hist.map(m => ({role: m.role === "model" ? "model" : "user", parts:[{text:String(m.text||"").slice(0,2000)}]}));
        const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash-lite"];
        let lastStatus = 0;
        for (const model of models) {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
            method:"POST",
            headers:{"Content-Type":"application/json","x-goog-api-key":env.GEMINI_API_KEY},
            body: JSON.stringify({systemInstruction:{parts:[{text:SYS}]}, contents, generationConfig:{maxOutputTokens:600}})
          });
          lastStatus = r.status;
          const d = await r.json().catch(() => null);
          const text = d?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();
          if (r.ok && text) return Response.json({text});
          if (r.status !== 404 && r.status !== 429) break;
        }
        return Response.json({error:"gemini_error", status:lastStatus}, {status:502});
      } catch(e) { return Response.json({error:"server_error"}, {status:500}); }
    }
    return env.ASSETS.fetch(request);
  }
};
