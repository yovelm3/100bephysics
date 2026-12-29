# פורמט החילופין לפיזיקה, גרסה 1

המסמך מגדיר מה הריפו של "100 בפיזיקה" מייצא, ומה B-Master קולט. הוא מיועד לשני קוראים: Claude Code שעובד בריפו של פיזיקה וכותב את הייצוא, ומי שבונה את הצד הקולט ב-B-Master.

נכתב 2026-12-06 מול הענף `claude/data-batch-08` של ריפו הפיזיקה ומול `content/schema.ts` של B-Master.

## העיקרון

ריפו הפיזיקה **לא** כותב בפורמט הפנימי של B-Master. הוא מייצא לפורמט חילופין ניטרלי, ו-B-Master מתרגם ממנו לפורמט הפנימי שלו. כך כל צד יכול לשנות את המבנה הפנימי שלו בלי לשבור את השני, והחוזה היחיד ביניהם הוא המסמך הזה.

נקודת המוצא היא `src/lib/content/portable.ts` שכבר קיים בריפו הפיזיקה. גרסה 1 היא אותו מבנה, עם השלמות שמפורטות בסעיף "מה חסר ב-portable היום".

## מה מייצאים ואיך

פקודה אחת בריפו הפיזיקה, `npm run export:bmaster`, כותבת תיקייה `export/v1/`:

```text
export/v1/
  manifest.json
  topics.json
  questions/<id>.json
  figures/<id>.svg
```

- הפקודה רצה רק אחרי ש-`content:check` עבר. ייצוא של תוכן שלא עבר בדיקה נכשל.
- התיקייה נשמרת בריפו (commit), כדי ש-B-Master ימשוך גרסה מסוימת לפי commit.
- מייצאים רק שאלות עם `status: "published"` ו-`needsReview: false`.
- `reviewNotes` לא מיוצא. אלה הערות עבודה פנימיות של בעל התוכן.

### manifest.json

```ts
type Manifest = {
  formatVersion: 1;
  subject: "physics";
  exportedAt: string;          // ISO date
  sourceCommit: string;        // git sha of the physics repo
  questionCount: number;
  files: { path: string; sha256: string }[];   // every file under export/v1 except the manifest
  svgVars: string[];           // every CSS variable the figures use, e.g. "--d-line"
  svgClasses: string[];        // every class the figures use, e.g. "label", "dim", "force", "heb"
};
```

ה-`sha256` מאפשר ל-B-Master לוודא שמה שפורסם זהה למה שיוצא, ולזהות אילו שאלות השתנו בין שני ייצואים.

## שאלה: `questions/<id>.json`

```ts
type ExchangeQuestion = {
  id: string;                  // "bagrut-1984-q1". Stable forever, see "Ids"
  topic: string;               // id from topics.json
  subtopic: string;            // id from topics.json
  position: number;            // order inside the subtopic
  source: {
    year: number | null;
    label: string | null;      // "1984 שאלה 1"
    origin: "ministry-bagrut" | "author" | "other";   // NEW, see "Rights"
    reworded: boolean;         // NEW: true when the text was rephrased from the original
  };
  level: "high-school" | "mechina";
  highSchoolChallenge: boolean;
  difficulty: 1 | 2 | 3 | 4 | 5;
  verification: { batch: string; date: string } | null;   // null = not blind-solved yet
  summary: string;             // one line, shown in lists
  concepts: string[];
  authorNote: string | null;   // the author's tip, shown to the student
  stem: string;                // text with inline $...$ LaTeX
  figure: { file: string; alt: string } | null;   // file is relative to export/v1/figures
  media3dUrl: string | null;
  parts: ExchangePart[];
};

type ExchangePart = {
  label: string;               // "א", "ב1". Unique inside the question
  intro: string | null;        // bridging text printed before this part
  prompt: string;
  skills: Skill[];             // the fixed list below
  answer: ExchangeAnswer;
  finalAnswer: string;         // shown to the student with the solution
  solution: SolutionStep[];
  rubric: string[] | null;     // key points for the AI grader. WITHHELD
  interaction: YesNoInteraction | null;   // WITHHELD
  hasAnimation: boolean;       // see "Animations"
};

type Skill = "understanding" | "principle" | "fbd" | "signs" | "algebra" | "units" | "graph";
```

### סוגי תשובה

```ts
type ExchangeAnswer =
  | { type: "number"; value: number; unit: string; tolerancePct: number | null }
  | { type: "multi"; items: { label: string; value: number; unit: string; tolerancePct: number | null }[] }
  | { type: "choice"; choices: string[]; correct: number }
  | { type: "open" };
```

- `tolerancePct: null` פירושו בדיקה לפי ספרות משמעותיות, כמו ב-`src/lib/answer-check.ts`.
- `unit` הוא מחרוזת מתוך רשימה סגורה. היום בשימוש: `m/s`, `m`, `N`, `s`, `m/s^2`, `kg`, `J`, `°`, `N/m`, `kg·m/s`, `h`, `Hz`, `rad/s`, `km/h`, `km`, `day`, `cm`, `N·s`, `year`, `s^2/m^3`, `cm/s`, `W`, `R`, `Hz^2`, `%`, ומחרוזת ריקה לגודל חסר יחידות. יחידה חדשה מוסיפים לרשימה בריפו הפיזיקה, והייצוא נכשל על יחידה שלא ברשימה.
- `choices` יכולות להכיל `$...$`.

### סעיף כן/לא מותנה

```ts
type YesNoInteraction = {
  kind: "yesno";
  correct: "yes" | "no";
  ifYes: { input: "number" | "text"; unit?: string };
  ifNo: { input: "number" | "text"; unit?: string };
  maxWrong: number;
  afterMaxWrong: string;
  hint: string;
};
```

זהה למה שמתואר ב-`docs/integration-notes.md` בריפו הפיזיקה.

### שלבי פתרון

```ts
type SolutionStep =
  | { explain: string }
  | { what: string; why: string; tex: string; eq?: string; check?: boolean }
  | { caption: string; head: string[]; rows: string[][] }      // a table answer
  | { draw: string; caption: string };                          // a drawn answer, inline SVG
```

זהה ל-`SolutionStepSchema` הקיים. `tex` ו-`eq` הם LaTeX בלי סימני `$`.

## מה חסר ב-portable היום

השדות האלה קיימים בקובצי התוכן אבל `toPortable` לא מוציא אותם. הייצוא לגרסה 1 חייב לכלול אותם:

| שדה | למה B-Master צריך אותו |
|---|---|
| `parts[].skills` | מעקב מיומנויות והמלצת תרגול |
| `parts[].rubric` | בדיקת סעיפים פתוחים ב-AI |
| `parts[].interaction` | סעיפי כן/לא מותנים |
| `position` | סדר השאלות בתת-נושא |
| `summary`, `concepts`, `authorNote` | רשימות, חיפוש, והטיפ של המחבר |
| `verification` (סבב ותאריך, לא רק כן/לא) | להציג רק שאלות מאומתות, ולדעת מתי |
| `source.origin`, `source.reworded` | שדות חדשים, ראו "זכויות" |
| `parts[].hasAnimation` | שדה חדש, ראו "הנפשות" |

`keyAnswer`, `group`, `status`, `needsReview`, `reviewNotes`, `pool` ו-`openToHighschool` לא מיוצאים. שני האחרונים כפולים ל-`level` ול-`highSchoolChallenge`.

## כללים שהייצוא אוכף

### מזהים

- `id` של שאלה לא משתנה לעולם. ב-B-Master ההגשות של תלמידים נשמרות לפי המזהה, ושינוי מזהה מוחק לתלמיד את ההיסטוריה.
- `label` של סעיף לא משתנה אחרי שהשאלה פורסמה, מאותה סיבה. איחוד או פיצול סעיפים בשאלה שכבר פורסמה דורש תיאום.
- B-Master מוסיף בעצמו קידומת מקצוע למזהה. ריפו הפיזיקה לא מוסיף קידומת.
- שאלה שהוסרה נשארת ב-`manifest` ברשימה `removed: string[]`, ולא פשוט נעלמת.

### טקסט

- נוסחה בתוך טקסט: `$...$` בלבד. אין `$$`, אין HTML, אין Markdown.
- הטקסט בעברית. מספרים ויחידות בתוך טקסט נכתבים בתוך `$...$`, כדי שלא יתהפכו בכיוון הקריאה.
- כל ביטוי LaTeX חייב לעבור רינדור ב-KaTeX בלי שגיאה. הבדיקה הזו כבר קיימת (`katex-check`).

### ציורים

- כל ציור עובר את `checkSvg` הקיים: מתחיל ב-`<svg`, יש `viewBox`, אין סקריפטים, אין מאזיני אירועים, אין קישורים חיצוניים, אין `foreignObject`.
- **אין צבע קבוע בציור.** כל `fill` ו-`stroke` הוא `var(--d-...)`, `none` או `currentColor`. B-Master כהה, והציור מקבל את הצבעים שלו דרך המשתנים. צבע קבוע כמו `#133328` ייראה שגוי על רקע כהה. זו בדיקה חדשה שצריך להוסיף.
- המשתנים המותרים היום: `--d-line`, `--d-body`, `--d-label`, `--d-dim`, `--d-hatch`, `--d-fill`, `--d-ask`, `--d-force`. משתנה חדש מוסיפים לרשימה ב-`manifest.svgVars`.
- מחלקות הטקסט המותרות: `label`, `dim`, `force`, `heb`. B-Master מספק להן עיצוב משלו.
- **מזהים פנימיים בציור חייבים להיות ייחודיים לקובץ.** היום ציורים שונים משתמשים באותו מזהה (למשל `f-hatch`, `f-dim`). כשכמה ציורים מופיעים באותו דף, הדפדפן לוקח את ההגדרה הראשונה לכולם. הייצוא מוסיף לכל מזהה קידומת של מזהה השאלה ושל מספר הציור.
- `alt` חובה ומתאר את הציור במילים, בלי לגלות תשובה.

### מה שלא מגיע לתלמיד

השדות `answer`, `finalAnswer`, `solution`, `rubric` ו-`interaction` מיוצאים באותו קובץ. B-Master אחראי לכך שהם לא נשלחים לדפדפן לפני שהתלמיד זכאי לראות אותם. ריפו הפיזיקה לא צריך לפצל קבצים.

## מסלולים

- `level: "high-school"` הוא מסלול התיכון. `level: "mechina"` הוא מסלול המכינה.
- תלמיד תיכון רואה את כל שאלות `high-school`, ועוד שאלות `mechina` עם `highSchoolChallenge: true`. תלמיד מכינה רואה הכול.
- B-Master עולה תחילה עם מסלול התיכון בלבד. שאלות מכינה מיוצאות כרגיל, ו-B-Master לא מציג אותן עד שהמסלול נפתח.

## topics.json

אותו קובץ כמו `content/topics.json`: רשימת נושאים, ולכל נושא רשימת תת-נושאים, כל אחד עם `id` ו-`name`. מזהי נושא ותת-נושא יציבים כמו מזהי שאלה. הסדר בקובץ הוא סדר ההצגה.

## זכויות

שני שדות חדשים ב-`source`:

- `origin`: מאיפה השאלה. `ministry-bagrut` לשאלת בגרות של משרד החינוך, `author` לשאלה שהמחבר כתב, `other` לכל מקור אחר.
- `reworded`: האם הנוסח שונה מהמקור.

שאלה עם `origin: "other"` לא מתפרסמת ב-B-Master עד שמקורה מובהר בכתב. פתרונות, ציורים והנפשות הם יצירה של בעל התוכן ואין להם שדה מקור.

## הנפשות

הנפשות הן קוד ולא נתונים, ולכן הן **לא חלק מתיקיית הייצוא `export/v1/`**. בקובץ השאלה מיוצא רק `hasAnimation` לכל סעיף.

**שלב 2 (2026-12-29):** ריפו הפיזיקה בונה את נגן ההנפשות כחבילה עצמאית, ו-B-Master מציג אותה בתוך מסגרת מבודדת, עם קובץ הצבעים שלו (`player/colors.css`). `npm run package:partner` בונה את `out/bagrut-mechanics-2016-2026` ואת קובץ ה-zip: 64 השאלות של 2016 עד 2026 בפורמט הזה בלי שינוי, הציורים, והנגן. כתובת המסגרת, ההודעות בין הדף למסגרת ודרישות השרת מתוארות ב-`README.md` של החבילה. הנגן לא תלוי בהרשמה או במסד הנתונים, וצריך לשמור על זה.

## מה B-Master צריך לבנות כדי לקלוט

הרשימה הזו היא הצד שלנו, והיא כאן כדי ששני הצדדים יראו את התמונה המלאה.

| מה מגיע | מה קיים היום ב-B-Master | מה צריך לבנות |
|---|---|---|
| `subject: physics` | `subject` מקובע ל-`cs`, `examIds` ל-`371`/`271`, `track` ו-`target_module` רשימות סגורות של מדמ"ח | רישום מקצוע, בחינה ומסלולים לפיזיקה ב-registry ובסכמה |
| תשובה `number` / `multi` | `shortAnswer` עם מפתח טקסטואלי | סוג סעיף מספרי, והעברת `answer-check.ts` עם הבדיקות שלו |
| תשובה `choice` לכל סעיף | `question_type: multiple_choice` ברמת השאלה | בחירה ברמת הסעיף |
| תשובה `open` עם `rubric` | בודק AI לפי `kind` | סוג בדיקה "הסבר לפי נקודות מפתח" |
| `interaction` כן/לא | אין | רכיב סעיף מותנה |
| `solution` מובנה | אין פתרון בתוכן השאלה בכלל | שדה פתרון ותצוגת "מה / למה / חישוב" |
| ציור SVG | ציורים מובנים לפי `kind` בלבד | סוג ציור SVG עם סינון, ומיפוי משתני `--d-*` לצבעי המערכת |
| `$...$` | סימוני מתמטיקה משלנו (` ```math `) | תרגום בקליטה, או תמיכה ב-`$...$` |
| `skills` של פיזיקה | מיומנויות מדמ"ח | רישום שבע המיומנויות |
| הקבצים עצמם | פרסום מ-`content/questions/**` בלבד | קליטה מריפו חיצוני, מוגבלת למקצוע, עם preview |
| גישה | פרימיום אחד | פרימיום לפי מקצוע |

## שאלות פתוחות

השאלות שהיו פתוחות נסגרו (2026-12-08, `docs/bmaster-partner-response.md`):

1. הנפשות: בשלב שני, כחבילת נגן. בגרסה 1 מיוצא רק `hasAnimation`.
2. מקור שבעת קובצי ה-PDF: ריכוזים לפי נושא של שאלות מכניקה מבחינות הבגרות הרשמיות של משרד החינוך, שבעל התוכן אסף במשך שנות הוראה. לכן `origin: "ministry-bagrut"`, חוץ משאלה אחת שמסומנת `other` (ראו למטה).
3. `finalAnswer` מוצג עם הפתרון המלא, ולא מיד אחרי תשובה נכונה.
4. ניקוד: בגרסה 1 אין ניקוד לסעיפים.

## מה מומש בריפו הפיזיקה (2026-12-07, עדכון 2026-12-08)

הייצוא קיים: `npm run export:bmaster` כותב את `export/v1/`. הקוד: `scripts/export-bmaster.ts`, ההגדרות והטיפוסים: `src/lib/content/exchange.ts`, בדיקות: `src/lib/content/exchange.test.ts`. הייצוא הראשון: 198 שאלות, 181 ציורים, אפס שאלות שהוסרו.

### השלמות והבהרות לחוזה

- **`removed: string[]` ב-manifest.** הסעיף "מזהים" מזכיר אותו אבל הוא חסר בטיפוס `Manifest`. הוא תמיד קיים, ובייצוא הראשון ריק. הייצוא קורא את ה-manifest הקודם ומעביר אליו כל מזהה שנעלם.
- **שני משתני צבע חדשים**, שניהם ב-`manifest.svgVars`:
  - `--d-paper`: צבע הדף שמתחת לציור. משמש לחורים ולנקודות חלולות (צירי גלגלות, למשל). אצלנו לבן, וב-B-Master צבע הרקע הכהה.
  - `--d-on-body`: טקסט או פרט שמצוירים על גוף מלא (`--d-body`), למשל "2 kg" כתוב בתוך קופסה. אצלנו לבן.
- **ערכי צבע מותרים בציור:** `var(--d-...)`, וגם `var(--d-a, var(--d-b))` (משתנה עם גיבוי), `none`, `currentColor`, ו-`url(#id)` לתבנית או למילוי שמוגדרים בתוך אותו ציור (פסי ההצללה `f-hatch`). אין `<style>` בתוך ציור. הבדיקה רצה גם ב-`content:check`, כך שציור חדש עם צבע קבוע נכשל כבר בבדיקת התוכן.
- **מזהים בציור:** כל מזהה פנימי מקבל קידומת `<questionId>-<figIndex>-`. הציורים בשאלה ממוספרים לפי הסדר: ציור השאלה הוא 1, והציורים בתוך הפתרון (`draw`) הם 2, 3 וכן הלאה (1, 2 וכן הלאה כשאין לשאלה ציור). גם כל `url(#...)` ו-`href="#..."` מתעדכנים. הייצוא נכשל אם נשאר מזהה בלי הקידומת, או הפניה למזהה שלא קיים באותו ציור.
- **`hasAnimation`:** `true` כשלסעיף יש הנפשה משלו. היום יש הנפשה לכל 875 הסעיפים.
- **`source.origin`:** כל שאלה במאגר הבגרות היא `ministry-bagrut`, חוץ מ-`bagrut-1980r-q2` ("1980 שאלה 2 (רחובות)"), שמסומנת `other`: בקובץ המקור היא מסומנת "רחובות", ואי אפשר לאשר שזו בחינה ארצית של משרד החינוך. הרשימה ב-`ORIGIN_OTHER` ב-`scripts/export-bmaster.ts`. שאלה מהמאגר השני (מכינה, עוד ריק) תהיה `author`.
- **`source.reworded`:** `false` לכל השאלות בגרסה 1 (החלטת בעל התוכן, 2026-12-08). שינוי נוסח קל אפשרי בייצוא מאוחר יותר, ואז הפיזיקה, המספרים והסעיפים יישארו זהים.
- **`alt` הוא טקסט רגיל לקורא מסך, בלי `$...$`.** מספרים בו כתובים כרגיל.
- **מספרים מחוץ ל-`$...$`:** הכלל נבדק כאזהרה ולא חוסם. 55 שאלות כוללות מספרים בטקסט רגיל, בעיקר מספור כמו "(1)", "היגד 2" או "עמוס 1". תא בטבלה או אפשרות בחירה שהם מספר בלבד לא נספרים.
- **הייצוא נכשל ולא כותב כלום** כשיש: יחידה שלא ברשימה, LaTeX שלא עובר KaTeX (בכל שדה, כולל אפשרויות בחירה, תאי טבלה ו-`eq`), `$$`, HTML או Markdown, צבע קבוע, משתנה או מחלקה שלא ברשימה, סעיף שפורסם ושה-`label` שלו נעלם, נושא שיוצא ונעלם, או שינויי תוכן שלא נשמרו ב-git (`--allow-dirty` לניסוי בלבד).
