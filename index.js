import express from "express";

import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
} from "@whiskeysockets/baileys";

import QRCode from "qrcode";

import { GoogleGenAI } from "@google/genai";

// ================= EXPRESS =================

const app = express();

app.set("view engine", "ejs");

let qrCodeData = null;

let botStatus = "Starting Bot...";

// ================= GEMINI =================

const ai = new GoogleGenAI({
  apiKey: "AIzaSyA1Qa-O03cILDhKghQpv4XddBkMbEybO6I",
});

// ================= CONFIG =================

const ACCESS_CODE = "8080";

// ================= MEMORY =================

let users = {};

// ================= BMI =================

function calculateBMI(weight, height) {
  const h = height / 100;

  const bmi = weight / (h * h);

  return bmi.toFixed(1);
}

function bmiCategory(bmi) {
  bmi = Number(bmi);

  if (bmi < 18.5) return "Underweight";

  if (bmi <= 24.9) return "Normal Weight";

  if (bmi <= 29.9) return "Overweight";

  return "Obese";
}

// ================= WORKOUTS =================

const workouts = {
  Beginner: `
🏋‍♂ WEEKLY GYM WORKOUT PLAN

━━━━━━━━━━━━━━
Beginner
━━━━━━━━━━━━━━

📅 DAY 1 – PR1 (Upper Body Basic)
• Wall Push-ups – 15×3
• Lat Pull Down – 15×3
• Chest Press – 15×3
• Shoulder Press – 15×3
• Bicep DB Curl – 15×3
• Tricep Overhead Ext – 15×3
➡ Cardio: 15 min Cross Trainer

━━━━━━━━━━━━━━

📅 DAY 2 – PR3 (Shoulders + Triceps)
• Shoulder Press – 15×3
• Side Lateral Raise – 15×3
• Front Raise – 15×3
• Tricep Kickback – 15×3
• Tricep Overhead Ext – 15×3
➡ Cardio: 15 min Cross Trainer

━━━━━━━━━━━━━━

📅 DAY 3 – CARDIO + ABS
Cardio (15–20 min):
• Cross Trainer / Treadmill / Cycling

Abs:
• Crunches – 20–25
• Plank – 30–45 sec
• Leg Raises – 15–20
• Russian Twist – 20–30

━━━━━━━━━━━━━━

📅 DAY 4 – PR4 (Legs)
• Leg Press – 15×3
• Leg Extension – 15×3
• Leg Curl – 15×3
• Calf Raises – 15×3
• Step Up (Front Kick) – 20×3
• Step Up (Side Kick) – 20×3
• Step Up (Knee Up) – 20×3

━━━━━━━━━━━━━━

📅 DAY 5 – PR2 (Back + Biceps)
• Lat Pull Down – 15×3
• Seated Row – 15×3
• Chest Press – 15×3
• Bicep Bar Curl – 15×3
• Hammer Curl – 15×3
• Bicep DB Curl – 15×3
➡ Cardio: 15 min Cross Trainer

━━━━━━━━━━━━━━

📅 DAY 6 – CARDIO + ABS
Cardio (20 min):
• Cross Trainer / Treadmill / Cycling

Abs:
• Crunches – 20–25
• Plank – 45 sec
• Leg Raises – 15–20
• Russian Twist – 30

━━━━━━━━━━━━━━
`,

  Intermediate: `
🏋‍♂ WEEKLY INTERMEDIATE WORKOUT PLAN

━━━━━━━━━━━━━━━━━━

📅 DAY 1 – PR-3 (Shoulders + Abs)

• Shoulder Press (Hammer Machine) – 15×15×15
• Side Lateral Raise – 15×15×15
• Front Raise – 15×15×15
• Rear Pec Deck Fly – 15×15×15
• Shrugs – 15×15×15
• ABS – Crunch – 15×15×15
• Leg Raise – 15×15×15
• Side-to-Side – 15×15×15

━━━━━━━━━━━━━━━━━━

📅 DAY 2 – PR-2 (Back + Biceps)

• Lat Pull Down – 15×15×15
• Seated Row – 15×15×15
• Close-Grip Lat Pull – 15×15×15
• T-Bar / DB Row – 15×15×15
• Pull Over – 15×15×15
• Bicep Bar Curl – 15×15×15
• Hammer Curl – 15×15×15
• Preacher Curl – 15×15×15

━━━━━━━━━━━━━━━━━━

📅 DAY 3 – CARDIO + ABS

Cardio (15–20 min):
• Cross Trainer / Treadmill / Cycling

Abs:
• Crunches – 20–25
• Plank – 30–45 sec
• Leg Raises – 15–20
• Russian Twist – 20–30

━━━━━━━━━━━━━━━━━━

📅 DAY 4 – PR-1 (Chest + Triceps)

• Chest Press – 20×20×20
• Dumbbell Fly – 15×15×15
• Flat DB Press – 15×15×15
• Pec Deck Fly – 15×15×15
• Push Down – 15×15×15
• Kick Back – 15×15×15
• Lying DB Extension – 15×15×15
• Bench Dips – 20×20×20

━━━━━━━━━━━━━━━━━━

📅 DAY 5 – PR-4 (Legs)

• Leg Press / Squat Machine – 20×20×20
• Leg Extension – 15×15×15
• Leg Press (Machine) – 15×15×15
• Leg Curl – 15×15×15
• Calf Raises – 20×20×20

━━━━━━━━━━━━━━━━━━

📅 DAY 6 – CARDIO + ABS

Cardio (20 min):
• Cross Trainer / Treadmill / Cycling

Abs:
• Crunches – 20–25
• Plank – 45 sec
• Leg Raises – 15–20
• Russian Twist – 30

━━━━━━━━━━━━━━━━━━]
`,

  Advanced: `
🏋️ ADVANCED 6-DAY WORKOUT SPLIT
(2 Muscle Groups Per Day)

━━━━━━━━━━━━━━━━━━

📅 DAY 1 – CHEST + TRICEPS

🔥 Chest: • Barbell Bench Press – 4 × 6–8
• Incline Dumbbell Press – 4 × 8–10
• Weighted Dips – 3 × 8–12
• Cable Fly – 3 × 12–15

💪 Triceps: • Close-Grip Bench Press – 3 × 8–10
• Skull Crushers – 3 × 10–12
• Rope Pushdown – 3 × 12–15

━━━━━━━━━━━━━━━━━━

📅 DAY 2 – BACK + BICEPS

🔥 Back: • Deadlift – 4 × 5–6
• Pull-Up – 4 × 8–12
• Barbell Row – 4 × 8–10
• Seated Cable Row – 3 × 10–12

💪 Biceps: • Barbell Curl – 3 × 8–10
• Hammer Curl – 3 × 10–12
• Preacher Curl – 3 × 12

━━━━━━━━━━━━━━━━━━

📅 DAY 3 – SHOULDERS + ABS

🔥 Shoulders: • Overhead Press – 4 × 6–8
• Lateral Raise – 4 × 12–15
• Rear Delt Fly – 4 × 12–15
• Barbell Shrug – 4 × 12

⚡ Abs: • Hanging Leg Raise – 4 × 15
• Cable Crunch – 4 × 15
• Plank – 3 × 60 sec

━━━━━━━━━━━━━━━━━━

📅 DAY 4 – LEGS + CALVES

🔥 Legs: • Back Squat – 4 × 6–8
• Romanian Deadlift – 4 × 8–10
• Leg Press – 3 × 12
• Leg Extension – 3 × 15
• Leg Curl – 3 × 15

🦵 Calves: • Standing Calf Raise – 4 × 20
• Seated Calf Raise – 4 × 20

━━━━━━━━━━━━━━━━━━

📅 DAY 5 – CHEST + BACK (POWER DAY)

⚡ Power Training: • Incline Bench Press – 4 × 6
• Weighted Pull-Up – 4 × 6
• Dumbbell Press – 3 × 8
• T-Bar Row – 3 × 8

━━━━━━━━━━━━━━━━━━

📅 DAY 6 – ARMS + SHOULDERS

💪 Arms: • EZ-Bar Curl – 3 × 10
• Incline Dumbbell Curl – 3 × 12
• Overhead Triceps Extension – 3 × 12
• Cable Pushdown – 3 × 15

🔥 Shoulders: • Arnold Press – 3 × 10
• Face Pull – 3 × 15

━━━━━━━━━━━━━━━━━━

📅 DAY 7 – RECOVERY

🚶 Light Walk
🧘 Stretching & Mobility
😴 Quality Sleep & Recovery

━━━━━━━━━━━━━━━━━━

✅ RULES FOR RESULTS: ✔ Progressive Overload
✔ Proper Form
✔ High Protein Diet
✔ 7–8 Hours Sleep
✔ Stay Consistent

🏆 Train Hard. Recover Smart. Grow Strong.
`,
};

// ================= AI DIET FUNCTION =================

async function generateDiet(data) {
  try {
    const prompt = `

Create a SHORT Indian budget-friendly diet plan.

Member Details:

Age: ${data.age}
Gender: ${data.gender}
Height: ${data.height} cm
Weight: ${data.weight} kg
BMI: ${data.bmi}
BMI Category: ${data.bmiCategory}
Diet Type: ${data.diet}

Requirements:
• 7 days
• WhatsApp friendly
• Simple formatting
• Short response
• Indian foods only
• Budget-friendly

Include:
• Breakfast
• Lunch
• Dinner
• Snacks
• Water Intake
• Protein Estimate

`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",

      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.log(error);

    return `
⚠️ AI is temporarily busy.
Please try again later.
`;
  }
}

// ================= WEBSITE =================

app.get("/", (req, res) => {
  res.render("qr", {
    qr: qrCodeData,
    status: botStatus,
  });
});

// ================= SERVER =================

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server Running On ${PORT}`);
});

// ================= BOT =================

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("auth");

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: false,
    browser: ["Ayodhya Fitness AI", "Chrome", "1.0.0"],
  });

  // ================= SAVE CREDS =================

  sock.ev.on("creds.update", saveCreds);

  // ================= CONNECTION =================

  sock.ev.on("connection.update", async (update) => {
    const { connection, qr, lastDisconnect } = update;

    if (qr) {
      console.log("📲 QR RECEIVED");

      botStatus = "Waiting For QR Scan";

      qrCodeData = await QRCode.toDataURL(qr);
    }

    if (connection === "open") {
      console.log("✅ WhatsApp Connected");

      botStatus = "WhatsApp Connected";

      qrCodeData = null;
    }

    if (connection === "close") {
      console.log("❌ Connection Closed");

      const reason = lastDisconnect?.error?.output?.statusCode;

      if (reason === DisconnectReason.loggedOut) {
        botStatus = "Logged Out";
      } else {
        botStatus = "Reconnecting...";

        setTimeout(() => {
          startBot();
        }, 5000);
      }
    }
  });

  // ================= MESSAGES =================

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];

    if (!msg.message || msg.key.fromMe) return;

    const chatId = msg.key.remoteJid;

    const text =
      msg.message.conversation || msg.message.extendedTextMessage?.text || "";

    const lower = text.toLowerCase().trim();

    console.log(`📩 ${chatId}: ${text}`);

    // ================= CREATE USER =================

    if (!users[chatId]) {
      users[chatId] = {
        verified: false,
        step: "start",
        data: {},
      };
    }

    let user = users[chatId];

    // ================= RESET =================

    if (lower === "reset") {
      users[chatId] = {
        verified: false,
        step: "start",
        data: {},
      };

      await sock.sendMessage(chatId, {
        text: "✅ Session Reset\n\nEnter Access Code Again.",
      });

      return;
    }

    // ================= ACCESS CODE =================

    if (!user.verified) {
      if (lower === ACCESS_CODE) {
        user.verified = true;

        user.step = "service";

        await sock.sendMessage(chatId, {
          text: `🏋️ *Ayodhya Fitness AI*

1️⃣ Diet Plan
2️⃣ Workout Plan

Reply with number.`,
        });
      }

      return;
    }

    // ================= SERVICE =================

    if (user.step === "service") {
      const services = {
        1: "diet",
        2: "workout",
      };

      if (!services[lower]) {
        await sock.sendMessage(chatId, {
          text: "❌ Invalid Option\nReply with 1 or 2.",
        });

        return;
      }

      user.data.service = services[lower];

      user.step = "gender";

      await sock.sendMessage(chatId, {
        text: `🚻 Select Gender

1️⃣ Male
2️⃣ Female

Reply with number.`,
      });

      return;
    }

    // ================= GENDER =================

    if (user.step === "gender") {
      const genders = {
        1: "Male",
        2: "Female",
      };

      if (!genders[lower]) {
        await sock.sendMessage(chatId, {
          text: "❌ Invalid Option\nReply with 1 or 2.",
        });

        return;
      }

      user.data.gender = genders[lower];

      user.step = "age";

      await sock.sendMessage(chatId, {
        text: "🎂 Enter Age:",
      });

      return;
    }

    // ================= AGE =================

    if (user.step === "age") {
      user.data.age = lower;

      user.step = "height";

      await sock.sendMessage(chatId, {
        text: "📏 Enter Height (cm):",
      });

      return;
    }

    // ================= HEIGHT =================

    if (user.step === "height") {
      user.data.height = lower;

      user.step = "weight";

      await sock.sendMessage(chatId, {
        text: "⚖️ Enter Weight (kg):",
      });

      return;
    }

    // ================= WEIGHT =================

    if (user.step === "weight") {
      user.data.weight = lower;

      user.data.bmi = calculateBMI(
        Number(user.data.weight),
        Number(user.data.height),
      );

      user.data.bmiCategory = bmiCategory(user.data.bmi);

      // ================= WORKOUT FLOW =================

      if (user.data.service === "workout") {
        user.step = "level";

        await sock.sendMessage(chatId, {
          text: `📈 Select Level

1️⃣ Beginner
2️⃣ Intermediate
3️⃣ Advanced

Reply with number.`,
        });

        return;
      }

      // ================= DIET FLOW =================

      user.step = "diet";

      await sock.sendMessage(chatId, {
        text: `🥗 Select Diet Preference

1️⃣ Vegetarian
2️⃣ Non-Vegetarian

Reply with number.`,
      });

      return;
    }

    // ================= WORKOUT LEVEL =================

    if (user.step === "level") {
      const levels = {
        1: "Beginner",
        2: "Intermediate",
        3: "Advanced",
      };

      if (!levels[lower]) {
        await sock.sendMessage(chatId, {
          text: "❌ Invalid Option\nReply with 1, 2 or 3.",
        });

        return;
      }

      const selectedLevel = levels[lower];

      await sock.sendMessage(chatId, {
        text: `📊 BMI: ${user.data.bmi}
📌 ${user.data.bmiCategory}

${workouts[selectedLevel]}`,
      });

      users[chatId] = {
        verified: true,
        step: "service",
        data: {},
      };

      return;
    }

    // ================= DIET TYPE =================

    if (user.step === "diet") {
      const diets = {
        1: "Vegetarian",
        2: "Non-Vegetarian",
      };

      if (!diets[lower]) {
        await sock.sendMessage(chatId, {
          text: "❌ Invalid Option\nReply with 1 or 2.",
        });

        return;
      }

      user.data.diet = diets[lower];

      await sock.sendMessage(chatId, {
        text: `⏳ Creating Your Diet Plan...

📊 BMI: ${user.data.bmi}
📌 ${user.data.bmiCategory}`,
      });

      const dietPlan = await generateDiet(user.data);

      await sock.sendMessage(chatId, {
        text: dietPlan,
      });

      users[chatId] = {
        verified: true,
        step: "service",
        data: {},
      };
    }
  });
}

startBot();
