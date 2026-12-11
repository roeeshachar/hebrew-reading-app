# עולם הקריאה בגרסה נייטיב (Swift): תכנון

כאן נמצא התכנון לכתיבה מחדש של האפליקציה ב-Swift, לאייפון. עדיין לא נכתב קוד.

- **[סטוריבורד](storyboard.md):** החוויה החדשה, מסך אחר מסך, עם הדמיות, המחקר שעומד מאחורי ההחלטות, ושאלות פתוחות.
- **[ארכיטקטורה](architecture.md):** SwiftUI + SpriteKit, אנימציות מ-Blender, שמע, זיהוי דיבור, מודל הנתונים, מבנה התיקיות, בדיקות ותוכנית בשלבים.

ההדמיות נוצרות מ-[`mockups/build.mjs`](mockups/build.mjs) לתוך [`img/`](img/):
```
node docs/native/mockups/build.mjs           # כל המסכים
node docs/native/mockups/build.mjs map feed  # רק חלק
```

<img src="img/map.png" width="200"> <img src="img/feed.png" width="200"> <img src="img/slide.png" width="200">
