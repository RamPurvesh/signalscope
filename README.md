# SignalScope

**We wanted to sell €1,000,000. We sold €900,000. Where did we fall short?**

SignalScope helps a team answer that question. It checks sales against a goal, finds the deals worth a closer look, and shows what the people working on them wrote.

### [Open the live demo →](https://signalscope-northstar.quietpartridge256.chatgpt.site/)

No sign-up or setup. The demo comes with a made-up company called Northstar Systems.

1. Click **Guided demo** at the bottom of the left menu.
2. Click **Next** to see where the sales gap is biggest.
3. Click **Next** again and choose any deal to read the team's notes.

## How to use SignalScope offline

1. **Download once.** While online, [save SignalScope.zip](https://github.com/RamPurvesh/signalscope/raw/refs/heads/main/docs/download/SignalScope.zip) to your computer.
2. **Unzip it.** In Downloads, right-click the ZIP and choose **Extract All** on Windows. On a Mac, double-click the ZIP.
3. **Open the app.** In the new folder, double-click **SignalScope.html**. If it opens as text, right-click it and choose **Open with → Chrome** or **Edge**.
4. **Try it without Wi-Fi.** Click **Guided demo** in the left menu, then **Next**. The sample data, spreadsheet imports and PDF reports work offline.

To use it again, reopen **SignalScope.html** in the same browser on the same computer. Changes stay in that browser and won’t sync with the live demo. Save important reports before clearing browser data.

![Check sales, find the gap, read the notes, then pick a task and decide who can help.](docs/images/how-it-works.svg)

## See how it works

### 1. Did we hit our goal?

We fell **€100,000 short**. The blue bars show the goal and the result. Red bars show where we missed the goal. Green bars show where we did better than expected.

![The sales chart starts at €1 million and ends at €900,000. The biggest red bar belongs to Channel Partnerships.](docs/images/overview.png)

### 2. Where should we look first?

On the **Sales** row, click **Investigate**. The biggest gap comes from sales through partners. In **Italy**, those partners sold €30,000 against a €120,000 goal. That's a €90,000 gap in one country.

![The explorer follows Sales to Channel Partnerships, Italy and 30 deals waiting for technical checks.](docs/images/path.png)

Those **30 delayed deals** could still bring in €184,000. Keep that amount separate from the €100,000 gap. The deals are still open.

### 3. What can we do about it?

Click **Open investigation**, then **API documentation**. Twelve deals have notes about missing instructions for connecting software. Click a deal to read the original note.

![The notes group 30 delays into 12 missing guides, 8 software compatibility issues, 6 compliance questions and 4 cases waiting for test access.](docs/images/reasons.png)

Click **Create action** to ask someone to publish the missing guide and check back with those 12 customers.

## Try changing the numbers

Open **Template Library** and download **Sales_Updated.xlsx**. Click **Upload data**, choose **Sales** and select that file. Follow the prompts and check that **Update existing records** is selected before you confirm.

In this example, 15 deals close. Sales rise to **€990,000** and the gap shrinks to **€10,000**. Spain now has the biggest gap in partner sales.

To start over, choose **Settings → Reset demo workspace**. The public demo keeps changes in your browser. The screenshots use fictional records.

[Three-minute walkthrough](docs/DEMO.md) · [Run the full app](docs/SETUP.md) · [How the calculations work](docs/ARCHITECTURE.md) · [Tests and limits](docs/VERIFICATION.md)
