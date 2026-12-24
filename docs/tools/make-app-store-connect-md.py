name = "Beanstalk: Height Predictor"
subtitle = "Growth Tracker & Calculator"
promo = "How tall will you be? See your spot on the growth chart and get an adult-height estimate with an honest range. A real method. No hype."
keywords = "prediction,measure,tall,increase,grow,max,taller,chart,puberty,quiz,percentile,child,kids,free,spurt"
description = """How tall will you be?

Beanstalk gives you a straight answer: your spot on the growth chart today, and an adult-height estimate with an honest range. It uses the Khamis-Roche method (Pediatrics, 1994) and the CDC growth charts, names them, and tells you how sure it is.

FOR TEENS 13+ AND FOR PARENTS
Set it up for yourself, or track your child on your own phone.

WHAT YOU GET
• Your height percentile on the CDC chart
• An adult-height estimate with its 9-in-10 range
• You next to your family: Mom, Dad, you now, you as an adult
• One measure day a month, and your growth rate once six months are in
• Signs worth showing a doctor, and a one-page growth PDF for the visit
• A share card for your estimate

HEALTHY HABITS, HONESTLY
• Sleep, activity and short posture, jumping and strength routines
• A forgiving streak, with one free miss a week
• Food logging by search, barcode, nutrition label or voice
• A weekly guide for protein, calcium, vitamin D, iron and zinc
• No calorie counting. No weight goals.

WHAT WE WON'T TELL YOU
Genes decide most of adult height. Sleep, food and activity support health and normal growth. They do not add height beyond that, and we will never say they do.

PRIVATE BY DESIGN
Everything stays on your phone. No account. No ads.

HOW SURE IS IT?
Nine in ten children end within about 5 cm of a Khamis-Roche estimate. The method was built on children in the United States, and a doctor's bone-age X-ray is more accurate. The app shows the range, never just one number.

SUBSCRIPTION
After a short setup quiz, Beanstalk needs a Beanstalk Plus subscription: yearly or weekly, with no free trial. The price is shown before you start. Payment is charged to your Apple Account. It renews unless you cancel at least 24 hours before the period ends, in your App Store account settings.

Beanstalk is not a medical device and does not give medical advice. If growth worries you, see a doctor.

Terms of Use (EULA): https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Privacy Policy: https://poohbear2.github.io/beanstalk-website/privacy/"""
whats_new = "The first version. Find your spot on the growth chart, get an adult-height estimate with an honest range, and build healthy habits."
sub_group = "Beanstalk Plus"
subs = [("Yearly", "Beanstalk Plus Yearly", "Estimate, updates, habits and food"), ("Weekly", "Beanstalk Plus Weekly", "Estimate, updates, habits and food")]
review_notes = """No account or sign-in is needed. Complete the short quiz with any values (for example: Me, born 05/01/2012, boy, 165 cm, 52 kg, mother 163 cm, father 178 cm, puberty started). After the quiz the app shows the subscription screen; everything after it, including the adult-height estimate, needs the subscription (test with a sandbox account). The method and its limits are disclosed in the app under Me > How it works (guideline 1.4.1): Khamis-Roche (Pediatrics 1994;94:504-7) and CDC 2000 growth charts. The app makes no claim that anything increases height. Children under 13 cannot set the app up for themselves; a parent adds them on the parent's device. All data is stored on the device; nothing is uploaded."""
captions = [
 ("How tall will you be?", "A real method. An honest range."),
 ("See where you stand", "Your spot on the CDC growth chart"),
 ("You and your family", "Mom, Dad, you now, you as an adult"),
 ("One measure day a month", "Watch your growth curve build"),
 ("Log food in seconds", "No calories. No weight goals."),
 ("Sleep, move, stand tall", "Small habits. A forgiving streak."),
]
limits = [("App Name", name, 30), ("Subtitle", subtitle, 30), ("Promotional Text", promo, 170), ("Keywords", keywords, 100), ("Description", description, 4000), ("What's New", whats_new, 4000), ("App Review notes", review_notes, 4000), ("Subscription group name", sub_group, 30)]
for _, dn, dd in subs: limits += [("Subscription display name", dn, 30), ("Subscription description", dd, 45)]
for label, text, cap in limits:
    n = len(text.encode('utf-8')) if label == "Keywords" else len(text)
    assert n <= cap, (label, n, cap)
kw = keywords.split(',')
for w in ['beanstalk','height','predictor','growth','tracker','calculator']: assert w not in kw, w
c = lambda label, text, cap: f"{len(text.encode('utf-8')) if label=='Keywords' else len(text)} of {cap}"
out = f"""# App Store Connect: text to paste

Every field is inside Apple's limit (count shown). The website is live at https://poohbear2.github.io/beanstalk-website/ (repo PoohBear2/beanstalk-website).

## App Information
**Name** ({c('App Name', name, 30)})
```
{name}
```
**Subtitle** ({c('Subtitle', subtitle, 30)})
```
{subtitle}
```
**Primary category:** Health & Fitness  **Secondary:** Lifestyle
**Content rights:** does not use third-party content.
**Age rating:** answer "None" to every content question, except Medical/Treatment Information: Infrequent/Mild. Not made for kids.

## Version page
**Promotional Text** ({c('Promotional Text', promo, 170)})
```
{promo}
```
**Description** ({c('Description', description, 4000)})
```
{description}
```
**Keywords** ({c('Keywords', keywords, 100)} bytes). Chosen from Apple's own search suggestions, most popular first: with the name and subtitle they cover "height predictor / prediction / measure / increase / max / tracker / calculator / chart", "grow tall(er)", "growth chart / tracker / spurt", "puberty quiz", "percentile growth chart", "child / kids growth tracker". These are search terms only; nothing the app shows promises extra height.
```
{keywords}
```
**What's New in This Version** ({c("What's New", whats_new, 4000)})
```
{whats_new}
```
**Support URL**
```
https://poohbear2.github.io/beanstalk-website/about/
```
**Marketing URL**
```
https://poohbear2.github.io/beanstalk-website/
```
**Privacy Policy URL** (App Information page)
```
https://poohbear2.github.io/beanstalk-website/privacy/
```
**Copyright**
```
2026 Jerry Zhou
```

## Subscriptions
**Group reference name / display name** ({c('Subscription group name', sub_group, 30)})
```
{sub_group}
```
""" + "".join(f"""**{k}: display name** ({len(dn)} of 30)
```
{dn}
```
**{k}: description** ({len(dd)} of 45)
```
{dd}
```
""" for k, dn, dd in subs) + f"""Yearly: $19.99, 1 year, introductory offer: free, 1 week. Weekly: $2.99, 1 week, no offer. Entitlement in RevenueCat: `plus`.

## App Review Information
**Sign-in required:** No.
**Notes** ({c('App Review notes', review_notes, 4000)})
```
{review_notes}
```

## App Privacy
- Data collection: Yes, **Purchases** only (purchase history, via RevenueCat), used for App Functionality, not linked to identity, not used for tracking.
- Health & fitness data, name and birth date are stored on the device only: answer "not collected".
- Tracking: No.

## Screenshots
Files are in `~/apps_I_build/beanstalk-store-assets/`: `iphone-screenshots/` (1206 × 2622) and `ipad-screenshots/` (2064 × 2752), in this order. Header: `header/header-3840x1646.png`. Search results: `search-results/search-results-3840x2560.png`.

| # | Headline | Line under it |
|---|---|---|
""" + "".join(f"| {i+1} | {h} | {s} |\n" for i, (h, s) in enumerate(captions)) + """
App icon: `app-icon/app-icon-1024.png` (already set in the app).
"""
open('APP-STORE-CONNECT.md', 'w').write(out)
import json; json.dump(captions, open('/Users/jerryzhou/apps_I_build/beanstalk-store-assets/_working/source/captions.json', 'w'))
for label, text, cap in limits[:6]: print(label, c(label, text, cap))
