# עולם הקריאה בגרסה נייטיב: ארכיטקטורה

המסמך מציע איך לבנות את האפליקציה מחדש ב-Swift, לאייפון בלבד. החוויה עצמה מתוארת ב-[storyboard.md](storyboard.md). זו הצעה לדיון, ועוד לא נכתב קוד.

## תקציר ההחלטות

| נושא | הבחירה | למה |
|---|---|---|
| שפה וממשק | **Swift 6 + SwiftUI** לכל המסכים "השקטים": מפה, מסע, הורים, הגדרות, סדנה | נייטיב, נגיש, RTL מובנה |
| משחקים מונפשים | **SpriteKit** בתוך `SpriteView`, סצנה אחת לכל משחק | מנוע 2D של אפל עם Metal מתחת. אטלסים, פיזיקה, פעולות (actions) ו-120Hz. אין תלות חיצונית |
| דמויות | **רצפי פריימים שמרונדרים ב-Blender** (ולא תלת-ממד חי) | זה שומר על המראה של היום ומבטל את עלות ה-WebGL |
| שמע | `AVAudioEngine` + `AVAudioPlayerNode` עם באפרים טעונים מראש. `AVSpeechSynthesizer` כגיבוי | אין השהיה, ואפשר למזג הברות בדיוק של דגימה |
| זיהוי דיבור | `SFSpeechRecognizer`, בזיהוי על המכשיר כשהוא נתמך. ההתאמה הסלחנית מ-`match.js` מועברת ל-Swift | הקוד כבר קיים ב-`SpeechPlugin.swift` |
| תוכן | `Content.json` שנוצר מ-`src/content.js` | מקור אחד בתקופת המעבר |
| התקדמות | קובץ JSON (`Codable`) ב-Application Support | פשוט, שקוף, קל לבדיקה |
| פרויקט | **XcodeGen** (`project.yml`) + חבילת Swift `ReadingCore` | אין קונפליקטים ב-`.pbxproj`, ואפשר לערוך את הקבצים גם ב-Linux |
| בדיקות | `swift test` ללוגיקה, XCUITest לצילומי מסך, ב-GitHub Actions על macOS | הריפו ציבורי, אז דקות ה-macOS חינמיות |
| הפצה | Xcode לבדיקה, TestFlight בהמשך | |

## 1. למה SwiftUI + SpriteKit

**הבעיה היום:** בבועות ובבוס, קנבס WebGL של Three.js מצויר מעל HTML שגם הוא מונפש (CSS). בכל פריים הדפדפן מרכיב שתי שכבות שמתעדכנות בנפרד, ובטלפון זה לפעמים נתקע.

**העיקרון בגרסה החדשה: מנוע ציור אחד לכל מסך.**
- **מסכים בלי אנימציה כבדה** (מפה, מסע, הורים, סדנה, מדבקות): SwiftUI בלבד. האנימציות הן אנימציות SwiftUI פשוטות (`withAnimation`, `PhaseAnimator`), ותמונות הדמויות מוצגות כ-`Image` או כרצף פריימים קטן.
- **משחקים** (מגלשה, האכילו את זוזי, בועות, בונים מילה, תוף, הגשר, קראו לי): `SKScene` אחת שממלאת את המסך. **כל מה שזז נמצא בתוך הסצנה**, כולל האריחים, המשבצות, זוזי, פס ההתקדמות וכפתור השמע. מעל הסצנה נשאר רק כפתור "בית" סטטי ב-SwiftUI, בלי אנימציה.
- **למה לא SwiftUI מעל SpriteKit מונפש?** בפורומים של אפל יש דיווחים על נפילות קצב פריימים ב-iOS 26 כשממשק SwiftUI מונפש מעל סצנת SpriteKit [A1][A2]. כשהממשק בתוך הסצנה, אין שתי שכבות שמתחרות.

**אלטרנטיבות שנשקלו:**
| אפשרות | למה לא |
|---|---|
| SwiftUI בלבד (גם למשחקים) | מצוין לממשק, אבל לפיזיקה של בועות, לגרירה עם קפיצה ולעשרות ספרייטים, SpriteKit פשוט יותר ויציב יותר |
| RealityKit / SceneKit (תלת-ממד חי) | זו אותה בעיה של היום (עלות תלת-ממד בזמן אמת) בשביל אפקט שאפשר לרנדר מראש. ואפל הודיעה ב-2025 ש-SceneKit נמצא בתחזוקה בלבד |
| Unity / Godot | תלות גדולה, גודל אפליקציה, ו-RTL ועברית עם ניקוד בעייתיים. אין צורך |
| Metal ישירות | יותר מדי עבודה בשביל משחק 2D |

### טקסט עברי עם ניקוד בתוך SpriteKit
`SKLabelNode` תומך ב-`attributedText`, אבל שליטה בניקוד ובמיקום מדויק עדיפה. ההצעה: **לצייר מראש כל אריח (אות, צירוף או מילה) לטקסטורה** עם CoreText (`UIGraphicsImageRenderer` + `NSAttributedString` בגופן Rubik) כשהמשחק נטען, ולשמור במטמון. כך:
- הניקוד מצויר על ידי מנוע הטקסט של המערכת, אותו מנוע שמצייר אותו נכון ב-SwiftUI.
- כל אריח הוא ספרייט רגיל, ולכן אין עלות טקסט בכל פריים.
- בדיקת יחידה תצלם את כל הצירופים ותשמור תמונות להשוואה, כדי לתפוס ניקוד שבור.

הגופן Rubik (רישיון OFL, כבר ב-`fonts/`) נארז באפליקציה. צריך להמיר woff2 ל-ttf, כמו שכבר מוסבר ב-`tools/blender/README.md`.

## 2. אנימציה חלקה: הכללים

1. **120Hz כשאפשר:** `SpriteView(scene:, preferredFramesPerSecond: 120)` ב-ProMotion, ו-60 בשאר המכשירים. התקציב הוא בערך 8 מילישניות לפריים (1000÷120).
2. **אטלסים:** כל דמות או משחק נמצאים ב-`.spriteatlas` אחד ב-Asset Catalog. Xcode אורז אותו, וזה מקטין את מספר קריאות הציור [A4][A5]. כל האטלסים של סצנה נטענים מראש (`SKTextureAtlas.preloadTextureAtlases`) לפני שהסצנה מוצגת, ולא באמצע משחק.
3. **אין יצירת אובייקטים בזמן משחק:** בועות ואריחים נלקחים ממאגר (pool) וחוזרים אליו.
4. **שמע לא חוסם:** כל השמע פועל בתור שלו (actor), והסצנה רק שולחת פקודות.
5. **מדידה, לא ניחוש:** `os_signpost` סביב טעינת סצנה ותחילת שמע. ב-Debug מוצגים `showsFPS` ו-`showsDrawCount`. Instruments (Animation Hitches, Time Profiler) על אייפון אמיתי בכל שלב.

## 3. דמויות: Blender מרנדר רצפי פריימים

היום `tools/blender/render_kit.py` מרנדר תמונה אחת לכל דמות (monster-happy / oh / sad), ו-Three.js מצייר את הדרקון בזמן אמת. ההצעה: **להרחיב את ה-Blender לרינדור של אנימציות קצרות** ולארוז אותן לאטלסים.

```
tools/blender/
  render_kit.py           # קיים: תמונות סטטיות
  sprites/
    rig_zuzi.py           # זוזי עם עצמות פשוטות: גוף, עיניים, פה, ידיים
    rig_dragon.py
    actions.py            # idle, wave, eat, chew, happy, oops, listen, sleep, point
    render_sprites.py     # מרנדר כל פעולה ל-PNG לפי פריים
    pack_atlas.py         # PNG -> native/Resources/Art.xcassets/Zuzi.spriteatlas
```

- **פרמטרים:** 12 עד 24 פריימים לשנייה (תנועה רכה מספיק לדמות מצוירת), 512×512 פיקסלים לפריים (@2x לדמות של כ-250 נקודות), רקע שקוף. לולאות (idle, listen) מתחילות ונגמרות באותה תנוחה.
- **גודל:** 9 פעולות × 16 פריימים בממוצע × בערך 40KB (HEIC/PNG דחוס באטלס) הם בערך 6MB לזוזי. סביר.
- **עקביות:** אותה מצלמה, אותה תאורה ואותם חומרים של `render_kit.py`, כדי שהדמות תיראה בדיוק כמו היום.
- **אותו דבר לאיורי המילים:** `tools/blender/words/` ממשיך לייצר את האיורים, ובנוסף גרסת "מדבקה" (מסגרת לבנה). כל מילה חדשה בתוכן צריכה פונקציה כזאת, כמו היום.
- **אפקטים** (ניצוצות, קונפטי, פיצוץ בועה): `SKEmitterNode` של SpriteKit, ולא רינדור.

## 4. שמע

```swift
actor AudioEngine {
    func preload(_ keys: [ClipKey]) async     // קורא mp3 ל-AVAudioPCMBuffer (מקוצץ משקט, כמו trimBounds)
    func play(_ items: [Utterance]) async     // תור: קליפ אם קיים, אחרת AVSpeechSynthesizer
    func blend(_ keys: [ClipKey], overlap: TimeInterval = 0.03) async  // כמו blendPlan ב-blend.js
    func stop()
}
```

- **מנוע:** `AVAudioEngine` עם כמה `AVAudioPlayerNode`. כל קליפ נטען פעם אחת לבאפר בזיכרון, וזה זול: כל קליפי האפליקציה הם כמה מגה-בייטים. `scheduleBuffer(at:)` מאפשר למזג הברות עם חפיפה מדויקת, מה שבווב דרש Web Audio. אם רוצים משהו פשוט יותר, `AVAudioPlayer` עם `prepareToPlay()` לכל קליפ מספיק להוראות, אבל לא למיזוג.
- **טעינה מראש:** לפני כל משחק, המתכנן יודע אילו פריטים יופיעו, ולכן טוען את הקליפים שלהם מראש.
- **מושב שמע (`AVAudioSession`):** `.playback` כברירת מחדל, כדי שהקול יישמע גם במצב שקט (כמו `AppDelegate.swift` היום). בזמן הקשבה עוברים ל-`.playAndRecord` עם `.defaultToSpeaker`, וחוזרים מיד אחר כך. מטפלים בהפרעות (שיחה נכנסת) ובשינוי מסלול (אוזניות).
- **גיבוי:** `AVSpeechSynthesizer` עם קול `he-IL`. אם אין קול עברי, הודעה להורה (לא לילד) באזור ההורים.
- **הקליפים:** אותה תיקיית `audio/` ואותו `audio/manifest.json`. שלב בבנייה מעתיק אותם לחבילת האפליקציה, כך שאין שכפול בריפו. הכלי `tools/generate-audio.mjs` ממשיך לעבוד כמו שהוא.

## 5. זיהוי דיבור

הקוד ב-[`ios/App/App/SpeechPlugin.swift`](../../ios/App/App/SpeechPlugin.swift) כבר עושה כמעט הכול. מעבירים אותו לממשק `async`, בלי Capacitor:

```swift
final class SpeechListener {
    static func authorize() async -> Bool                       // מיקרופון + זיהוי, רק אחרי הסכמת הורה
    func listenOnce(locale: "he-IL", timeout: 8, hints: [String]) async -> ListenResult  // alternatives + error
}
```

שיפורים לעומת היום:
- **על המכשיר כשאפשר:** אם `recognizer.supportsOnDeviceRecognition`, מגדירים `request.requiresOnDeviceRecognition = true`, והשמע לא יוצא מהמכשיר. צריך לבדוק על מכשיר אמיתי אם זה נתמך בעברית. הטקסט במסך ההסכמה משתנה בהתאם.
- **רמזים:** `request.contextualStrings = [המילה, המילה בלי ניקוד, ההברות]` מטה את הזיהוי לכיוון המילה הצפויה.
- **ההתאמה:** `Matcher.swift` הוא העתקה של [`src/match.js`](../../src/match.js) (הסרת ניקוד, אותיות סופיות, משפט שמכיל את המילה, טעות של אות אחת במילה של 4 אותיות ומעלה). **מקרי הבדיקה נשמרים בקובץ JSON משותף** (`shared/fixtures/match-cases.json`), ששתי מערכות הבדיקות קוראות: `node --test` היום ו-`swift test` מחר. כך ההתנהגות זהה.
- **אותם כללים:** אחרי 3 ניסיונות קוראים ביחד, שקט 3 פעמים מעביר למצב אישור הורה, ו-`not-allowed` מציג כפתורי אישור להורה.

## 6. תוכן והתקדמות

### 6.1 תוכן
בתקופת המעבר `src/content.js` הוא המקור. סקריפט חדש, `tools/export-content.mjs`, מייצא אותו ל-`native/Resources/Content.json`, ובדיקה מוודאת שהקובץ מעודכן. כשהווב יפסיק לשמש, עורכים את ה-JSON ישירות.

```swift
struct Letter: Codable  { id: String; ch: Character; name: String /* אָלֶף */; sound: String /* אַ */ ; soundGroup: Int? }
struct Vowel: Codable   { id: String; mark: String; suffix: String?; name: String }
struct Syllable: Codable{ id: String /* lamed-kamatz */; text: String /* לָ */; letter: String; vowel: String }
struct Word: Codable    { id: String; plain: String; pointed: String; syllables: [String]; clusters: [String]; firstLetter: String; picture: String }
struct Island: Codable  { id: Int; title: String; newLetters: [String]; newVowels: [String]; words: [String]; story: Story? }
struct Story: Codable   { pages: [[String]] /* מילים מנוקדות */; picture: String }
```

- **מילה שאפשר לפענח:** פונקציה טהורה `isDecodable(word, known:)` בודקת שכל האותיות והתנועות כבר נלמדו. בדיקה מוודאת שכל מילה ששויכה לאי באמת עוברת את הבדיקה.
- **הכללים של היום עוברים כמו שהם:** `SOUND_GROUPS`, `NAME_WORD_IDS`, `wordClusters`, `PART_CLIPS`, אותיות סופיות (`lab-logic.js`), בניית שאלה (`rounds.js`, `challenges.js`). כל אחד מהם הופך לפונקציה ב-`ReadingCore`, עם הבדיקות הקיימות מתורגמות.

### 6.2 התקדמות ומתזמן
```swift
struct ItemProgress: Codable { item: ItemID; box: Int /* 0...4 */; due: Date; seen: Int; correct: Int; lastHint: Int }
struct Profile: Codable { name: String; age: Int; startIsland: Int; dailyMinutes: Int; readAloud: Bool; consentAt: Date? }
struct DayLog: Codable { date: Date; minutes: Double; items: Int }
struct SaveFile: Codable { version: Int; profile: Profile; items: [ItemID: ItemProgress]; days: [DayLog]; stickers: [String]; bridges: [Int: Int] }
```
- **מתזמן לייטנר:** המרווחים לפי קופסה הם [אותו מסע, יום, 3 ימים, 7 ימים, 14 ימים]. תשובה בלי רמז מעלה קופסה, ורמז 2 או 3 מחזיר לקופסה 1. הכול בפונקציות טהורות עם שעון מוזרק, כדי שאפשר יהיה לבדוק "מה יקרה בעוד שבוע".
- **מתכנן המסע (`JourneyPlanner`):** מקבל את מצב ההתקדמות ומחזיר שלוש תחנות: חימום מהפריטים שהגיע זמנם, 1–2 פריטים חדשים, ומשחק בתמהיל של בערך 70/30. המתכנן משתמש במחולל אקראי עם seed, כדי שהבדיקות יהיו דטרמיניסטיות.
- **שמירה:** קובץ JSON אחד ב-Application Support, שנכתב בצורה אטומית (`.atomic`) אחרי כל פריט. גרסת סכמה ופונקציית הגירה. לא SwiftData: הנתונים קטנים, ו-JSON קל לבדוק, לגבות ולמחוק.
- **פרטיות:** אין רשת בכלל, חוץ מזיהוי הדיבור של אפל (אם לא על המכשיר). אין SDK חיצוני. `PrivacyInfo.xcprivacy` מצהיר: אין איסוף נתונים, ושימוש ב-UserDefaults ובזמני קבצים רק לצורך הפונקציה.

## 7. מבנה התיקיות

הפרויקט הנייטיב חי ליד אפליקציית הווב, שנשארת כרפרנס עד שמחליפים אותה:

```
hebrew-reading-app/
├── index.html, src/, styles.css …     # אפליקציית הווב (רפרנס, לא משתנה)
├── ios/                               # עטיפת Capacitor הנוכחית (תימחק כשהנייטיב יחליף)
├── audio/  assets/  fonts/            # משותף: קליפים, אמנות, גופנים
├── shared/fixtures/                   # מקרי בדיקה משותפים ל-JS ול-Swift (match, blend, rounds)
├── tools/
│   ├── blender/sprites/               # חדש: רינדור רצפי פריימים ואטלסים
│   └── export-content.mjs             # חדש: content.js -> Content.json
├── native/
│   ├── project.yml                    # XcodeGen: מגדיר את הפרויקט
│   ├── App/
│   │   ├── ReadingWorldApp.swift
│   │   ├── Navigation/                # AppRouter, מסלול המסכים
│   │   ├── Screens/                   # Welcome, Map, Journey, Reward, Sleep, StickerBook, Lab
│   │   ├── Parent/                    # ParentGate, Setup, ParentArea, SpeechConsent
│   │   └── Components/                # ZuziView (רצף פריימים ב-SwiftUI), SpeakerButton, …
│   ├── Scenes/                        # SpriteKit: SlideScene, FeedScene, BubblesScene, BuildScene, DrumScene, BridgeScene, ReadScene
│   │   └── Kit/                       # TileFactory (CoreText לטקסטורות), Pools, Sprites, HUD בתוך הסצנה
│   ├── Services/                      # AudioEngine, SpeechListener, SaveStore
│   ├── Packages/ReadingCore/          # חבילת Swift בלי UIKit: Content, Matcher, Blend, Scheduler, JourneyPlanner, Questions
│   │   ├── Sources/ReadingCore/
│   │   └── Tests/ReadingCoreTests/
│   ├── Resources/
│   │   ├── Content.json
│   │   ├── Art.xcassets               # אטלסים של דמויות ואיורי מילים
│   │   ├── Fonts/                     # Rubik ttf
│   │   └── PrivacyInfo.xcprivacy
│   └── UITests/                       # XCUITest: מסלולים וצילומי מסך
└── .github/workflows/native.yml
```

- **XcodeGen:** קובץ ה-`.xcodeproj` נוצר מ-`project.yml` (`xcodegen generate`) ולא נשמר ב-git, או נשמר ומתעדכן רק דרך הכלי. כך אפשר להוסיף קבצים גם מסשן Linux בענן בלי לגעת ב-pbxproj.
- **הקליפים והאמנות:** "build phase" מעתיק את `audio/` ואת האיורים הדרושים לחבילה, בלי להעתיק אותם בריפו.
- **Bundle ID חדש** (למשל `…readingworld.native`), כדי שהאפליקציה החדשה תותקן ליד הישנה בזמן הבדיקות.

## 8. בדיקות

| שכבה | כלי | איפה רץ |
|---|---|---|
| לוגיקה (`ReadingCore`): תוכן, התאמה, מיזוג, מתזמן, מתכנן, שאלות | `swift test` (XCTest או Swift Testing) | GitHub macOS. אפשר גם בענן על Linux אם מתקינים את toolchain של Swift, כי החבילה לא תלויה ב-UIKit |
| זהות בין JS ל-Swift | אותם קבצים ב-`shared/fixtures/` | `npm test` ו-`swift test` |
| ציור טקסט וניקוד | צילום של כל הצירופים לתמונה והשוואה (snapshot) | macOS |
| מסלולים | XCUITest: הפעלה ראשונה → הגדרה → מפה → מסע → מדבקה → שינה. שער הורים. הסכמה | סימולטור iPhone ב-GitHub |
| צילומי מסך | XCUITest עם `launchArguments` (`-uiTesting -seed 1 -screen feed -state fixtures/island2.json`) כדי להגיע לכל מסך במצב קבוע. `XCTAttachment` שומר צילום | סימולטור. הצילומים עולים כ-artifact של ה-workflow, כדי שאפשר יהיה לראות אותם בלי Mac |
| ביצועים | `XCTOSSignpostMetric`, ו-Instruments ידנית על אייפון אמיתי | macOS ומכשיר |

**הערה חשובה:** סשנים של Claude בענן רצים על Linux, בלי Xcode ובלי סימולטור. לכן:
- כל הלוגיקה בחבילה טהורה שאפשר לבנות ולבדוק גם בלי Mac.
- `native.yml` ב-GitHub Actions (`runs-on: macos-latest`) מריץ `xcodegen`, `xcodebuild build`, `swift test` ו-XCUITest, ומעלה את צילומי המסך. הריפו ציבורי, ולכן הדקות חינמיות. כך כל שינוי מהענן נבדק על Mac אמיתי.
- הבדיקה האמיתית של חלקות אנימציה ושל זיהוי דיבור דורשת אייפון אמיתי. אלה צעדים ידניים של המשתמש.

## 9. הפצה (בהמשך)

1. **עכשיו:** Xcode → Run על האייפון, עם Apple ID חינמי (ההתקנה מחזיקה 7 ימים), כמו ב-[`docs/ios.md`](../ios.md).
2. **TestFlight:** דורש חשבון מפתח בתשלום (99$ לשנה). אפשר להעלות מ-GitHub Actions עם `xcodebuild archive` + `altool`/`notarytool`, או דרך Xcode Cloud. מפתח ה-API של App Store Connect נשמר כסוד ב-GitHub ולא בריפו.
3. **App Store, קטגוריית הילדים (אם בכלל):** בחירת קבוצת גיל (5 ומטה, או 6–8). תווית פרטיות "Data Not Collected". שער הורים לפני כל קישור או רכישה. אין SDK של צד שלישי ואין שליחת מידע מזהה [A6][A7]. מדיניות פרטיות כתובה. זיהוי הדיבור שולח שמע לאפל (אם לא על המכשיר), וצריך לציין את זה בבירור.

## 10. תוכנית עבודה בשלבים

| שלב | מה נבנה | איך יודעים שסיימנו |
|---|---|---|
| **1. שלד + סצנה אחת (בדיקת ביצועים)** | `native/` עם XcodeGen. אפליקציית SwiftUI: מסך פתיחה → מפה פשוטה → משחק "האכילו את זוזי" ב-SpriteKit, עם 3 מילים קבועות. זוזי מונפשת מרצפי פריימים (idle, eat, happy) שמרונדרים ב-Blender ונארזים לאטלס. אריחי הברה מצוירים ב-CoreText. `AudioEngine` עם טעינה מראש ומיזוג. `native.yml` בונה ומריץ בדיקה אחת | **על אייפון אמיתי:** 120fps (או 60 יציב) בלי קפיצות ב-Instruments, השמע מתחיל פחות מ-50ms אחרי נגיעה, פתיחה מתחת לשנייה, זיכרון מתחת ל-150MB, וניקוד נכון בכל האריחים. **נקודת החלטה:** אם SpriteKit לא עומד בזה, בוחנים חלופה לפני שממשיכים |
| 2. ליבה | `ReadingCore`: תוכן מ-JSON, Matcher, Blend, מתזמן, מתכנן המסע. `shared/fixtures`. שמירה. סקריפט הייצוא | `swift test` ירוק, ואותם מקרים עוברים ב-`npm test` |
| 3. משחקים | מגלשת הצירופים, מה שומעים בהתחלה, בועות, בונים מילה, תוף. סולם הרמזים | כל משחק משוחק מתחילתו ועד סופו בסימולטור, עם צילומי מסך ב-CI |
| 4. העולם | מפה עם איים, מסע, מדבקות, ספר מדבקות, שינה, הגשר | מסלול XCUITest מלא |
| 5. הורים | שער, הגדרה ראשונה, אזור הורים, זמן יומי | בדיקה שהשער לא נפתח בלי התשובה הנכונה |
| 6. קריאה בקול וסיפורים | `SpeechListener`, הסכמה, "קראו לי", הסיפורים | בדיקה על אייפון: זיהוי על המכשיר בעברית? |
| 7. ליטוש | נגישות (VoiceOver להורה, Dynamic Type באזור ההורים), אייקון, מסך טעינה, תוכן מורחב (אמנות ושמע) | TestFlight |

אחרי שלב 7: למחוק את `ios/` (Capacitor) ולהעביר את אפליקציית הווב לתיקיית `web/` כרפרנס, או להשאיר אותה כפי שהיא באתר.

## מקורות

- [A1] SpriteKit framerate drop on iOS 26 (SwiftUI menu over SpriteKit). [Apple Developer Forums](https://developer.apple.com/forums/thread/800952?answerId=870617022)
- [A2] SpriteKit/RealityKit + SwiftUI performance regression on iOS 26. [Apple Developer Forums](https://developer.apple.com/forums/thread/804973)
- [A4] Maximizing texture performance. [Apple Docs](https://developer.apple.com/documentation/spritekit/maximizing-texture-performance)
- [A5] About texture atlases. [Apple Docs](https://developer.apple.com/documentation/spritekit/about-texture-atlases)
- [A6] App Review Guidelines (1.3, 5.1.4). [developer.apple.com](https://developer.apple.com/app-store/review/guidelines/)
- [A7] Kids apps ושערי הורים. [developer.apple.com/kids](https://developer.apple.com/kids/)
- Human Interface Guidelines: games. [developer.apple.com](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)
