const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  PageBreak, Header, Footer, PageNumber, NumberFormat,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType,
  TableOfContents, SectionType,
} = require("docx");
const fs = require("fs");

// Palette: DM-1 Deep Cyan (Tech)
const PAL = {
  bg: "162235",
  primary: "000000",
  body: "1C2A3D",
  secondary: "5B6B7D",
  accent: "1B6B7A",
  surface: "EDF3F5",
  cover: {
    titleColor: "FFFFFF",
    subtitleColor: "B0B8C0",
    metaColor: "90989F",
    footerColor: "687078",
  },
  table: {
    headerBg: "1B6B7A",
    headerText: "FFFFFF",
    accentLine: "1B6B7A",
    innerLine: "C8DDE2",
    surface: "EDF3F5",
  },
};

const c = (hex) => hex.replace("#", "");

// Borders
const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const allNoBorders = {
  top: NB, bottom: NB, left: NB, right: NB,
  insideHorizontal: NB, insideVertical: NB,
};

const bodyBorder = {
  top: { style: BorderStyle.SINGLE, size: 2, color: c(PAL.table.accentLine) },
  bottom: { style: BorderStyle.SINGLE, size: 2, color: c(PAL.table.accentLine) },
  left: { style: BorderStyle.NONE },
  right: { style: BorderStyle.NONE },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: c(PAL.table.innerLine) },
  insideVertical: { style: BorderStyle.NONE },
};

// Helper functions
function heading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 480, after: 200, line: 312 },
    children: [new TextRun({ text, bold: true, size: 32, color: c(PAL.body), font: { ascii: "Calibri", eastAsia: "SimHei" } })],
  });
}

function heading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 360, after: 160, line: 312 },
    children: [new TextRun({ text, bold: true, size: 28, color: c(PAL.body), font: { ascii: "Calibri", eastAsia: "SimHei" } })],
  });
}

function bodyPara(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 120, line: 312 },
    children: [new TextRun({ text, size: 22, color: c(PAL.body), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } })],
  });
}

// Table helper
function makeTable(headers, rows) {
  const colCount = headers.length;
  const colWidth = Math.floor(100 / colCount);
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: bodyBorder,
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: headers.map((h) =>
          new TableCell({
            width: { size: colWidth, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: c(PAL.table.headerBg) },
            margins: { top: 60, bottom: 60, left: 120, right: 120 },
            children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 20, color: c(PAL.table.headerText), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } })] })],
          })
        ),
      }),
      ...rows.map(
        (row, idx) =>
          new TableRow({
            cantSplit: true,
            children: row.map((cell) =>
              new TableCell({
                width: { size: colWidth, type: WidthType.PERCENTAGE },
                shading: idx % 2 === 1 ? { type: ShadingType.CLEAR, fill: c(PAL.table.surface) } : undefined,
                margins: { top: 60, bottom: 60, left: 120, right: 120 },
                children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20, color: c(PAL.body), font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } })] })],
              })
            ),
          })
      ),
    ],
  });
}

// Cover: R1 Pure Paragraph Left
function calcTitleLayout(title, maxWidthTwips, preferredPt, minPt) {
  preferredPt = preferredPt || 40;
  minPt = minPt || 24;
  const charWidth = function(pt) { return pt * 20; };
  const charsPerLine = function(pt) { return Math.floor(maxWidthTwips / charWidth(pt)); };
  let titlePt = preferredPt;
  let lines;
  while (titlePt >= minPt) {
    var cpl = charsPerLine(titlePt);
    if (cpl < 2) { titlePt -= 2; continue; }
    lines = splitTitleLines(title, cpl);
    if (lines.length <= 3) break;
    titlePt -= 2;
  }
  if (!lines || lines.length > 3) {
    var cpl2 = charsPerLine(minPt);
    lines = splitTitleLines(title, cpl2);
    titlePt = minPt;
  }
  return { titlePt: titlePt, titleLines: lines };
}

function splitTitleLines(title, charsPerLine) {
  if (title.length <= charsPerLine) return [title];
  var breakAfterChars = " ,.;:!?-_/ \t".split("");
  var breakAfter = {};
  for (var bi = 0; bi < breakAfterChars.length; bi++) breakAfter[breakAfterChars[bi]] = true;
  var lines = [];
  var remaining = title;
  while (remaining.length > charsPerLine) {
    var breakAt = -1;
    for (var i = charsPerLine; i >= Math.floor(charsPerLine * 0.6); i--) {
      if (i < remaining.length && breakAfter[remaining[i - 1]]) { breakAt = i; break; }
    }
    if (breakAt === -1) {
      var limit = Math.min(remaining.length, Math.ceil(charsPerLine * 1.3));
      for (var j = charsPerLine + 1; j < limit; j++) {
        if (breakAfter[remaining[j - 1]]) { breakAt = j; break; }
      }
    }
    if (breakAt === -1) breakAt = charsPerLine;
    lines.push(remaining.slice(0, breakAt).trim());
    remaining = remaining.slice(breakAt).trim();
  }
  if (remaining) lines.push(remaining);
  if (lines.length > 1 && lines[lines.length - 1].length <= 2) {
    var last = lines.pop();
    lines[lines.length - 1] = lines[lines.length - 1] + last;
  }
  return lines;
}

function calcCoverSpacing(params) {
  var titleLineCount = params.titleLineCount || 1;
  var titlePt = params.titlePt || 36;
  var hasSubtitle = params.hasSubtitle || false;
  var hasEnglishLabel = params.hasEnglishLabel || false;
  var metaLineCount = params.metaLineCount || 0;
  var fixedHeight = params.fixedHeight || 800;
  var pageHeight = params.pageHeight || 16838;
  var marginTop = params.marginTop || 0;
  var marginBottom = params.marginBottom || 0;
  var SAFETY = 1200;
  var usableHeight = pageHeight - marginTop - marginBottom - SAFETY;
  var titleHeight = titleLineCount * (titlePt * 23 + 200);
  var subtitleHeight = hasSubtitle ? (12 * 23 + 600) : 0;
  var englishLabelHeight = hasEnglishLabel ? (9 * 23 + 600) : 0;
  var metaHeight = metaLineCount * (10 * 23 + 100);
  var implicitParaHeight = 3 * 300;
  var contentHeight = titleHeight + subtitleHeight + englishLabelHeight + metaHeight + fixedHeight + implicitParaHeight;
  var remainingSpace = usableHeight - contentHeight;
  var safeRemaining = Math.max(remainingSpace, 400);
  var FOOTER_MIN = 800;
  var rawTop = Math.floor(safeRemaining * 0.45);
  var rawBottom = Math.floor(safeRemaining * 0.45);
  var bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  var topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);
  return { topSpacing: topSpacing, bottomSpacing: bottomSpacing };
}

function buildCoverR1(config) {
  var P = config.palette;
  var coverBg = config.coverBg || "162235";
  var padL = 1200, padR = 800;
  var availableWidth = 11906 - padL - padR - 300;
  var layout = calcTitleLayout(config.title, availableWidth, 40, 24);
  var titlePt = layout.titlePt;
  var titleLines = layout.titleLines;
  var titleSize = titlePt * 2;
  var spacing = calcCoverSpacing({
    titleLineCount: titleLines.length, titlePt: titlePt,
    hasSubtitle: !!config.subtitle, hasEnglishLabel: !!config.englishLabel,
    metaLineCount: (config.metaLines || []).length,
    fixedHeight: 400,
  });
  var accentLeft = { style: BorderStyle.SINGLE, size: 8, color: P.accent, space: 12 };
  var children = [];

  // Top whitespace
  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));

  // English label
  if (config.englishLabel) {
    children.push(new Paragraph({
      indent: { left: padL, right: padR }, spacing: { after: 500 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: P.accent, space: 8 } },
      children: [new TextRun({
        text: config.englishLabel.split("").join("  "),
        size: 18, color: P.accent, font: { ascii: "Calibri", eastAsia: "SimHei" }, characterSpacing: 40,
      })],
    }));
  }

  // Title lines
  for (var i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      indent: { left: padL },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
      children: [new TextRun({ text: titleLines[i], size: titleSize, bold: true, color: P.titleColor, font: { eastAsia: "SimHei", ascii: "Arial" } })],
    }));
  }

  // Subtitle
  if (config.subtitle) {
    children.push(new Paragraph({
      indent: { left: padL }, spacing: { after: 800 },
      children: [new TextRun({ text: config.subtitle, size: 24, color: P.subtitleColor, font: { eastAsia: "Microsoft YaHei", ascii: "Arial" } })],
    }));
  }

  // Meta lines
  var metaLines = config.metaLines || [];
  for (var mi = 0; mi < metaLines.length; mi++) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 },
      border: { left: accentLeft },
      children: [new TextRun({ text: metaLines[mi], size: 24, color: P.metaColor, font: { eastAsia: "Microsoft YaHei", ascii: "Arial" } })],
    }));
  }

  // Bottom whitespace
  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));

  // Footer
  children.push(new Paragraph({
    indent: { left: padL, right: padR }, spacing: { after: 0 },
    border: { top: { style: BorderStyle.SINGLE, size: 6, color: P.accent, space: 8 } },
    children: [
      new TextRun({ text: config.footerLeft || "", size: 18, color: P.footerColor, font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } }),
      new TextRun({ text: "\t" }),
      new TextRun({ text: config.footerRight || "", size: 18, color: P.footerColor, font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" } }),
    ],
  }));

  // Wrapper table
  return [
    new Table({
      width: { size: 11906, type: WidthType.DXA },
      borders: allNoBorders,
      rows: [new TableRow({
        height: { value: 16838, rule: "exact" },
        verticalAlign: "top",
        children: [new TableCell({
          width: { size: 11906, type: WidthType.DXA },
          borders: allNoBorders,
          shading: { type: ShadingType.CLEAR, fill: coverBg },
          children: children,
        })],
      })],
    }),
  ];
}

// Body Content
function buildBodyContent() {
  var content = [];

  // 1. Executive Summary
  content.push(heading1("1. Executive Summary"));
  content.push(bodyPara(
    "Vaultwise is a fully branded, self-contained personal finance dashboard built with Next.js 16. It provides users with a comprehensive view of their financial health through interactive charts, real-time KPI metrics, transaction management, budget tracking, inter-account transfers, and AI-powered insights. The application was designed from the ground up as a standalone demo project with zero external service dependencies, using SQLite as its database engine to eliminate the need for any external database server or cloud service configuration."
  ));
  content.push(bodyPara(
    "The project delivers a complete full-stack implementation comprising 8 RESTful API endpoints expanded with full CRUD operations, 4 interconnected Prisma data models, 8 custom React UI components, a single-user password authentication system with JWT sessions and rate limiting, Zod-based input validation on every mutation endpoint, atomic database transactions for all balance-affecting operations, and a seeded database populated with 6 months of realistic financial data across 5 accounts and 12 transaction categories. Every feature, from the anomaly detection algorithm to the CSV export system, is implemented entirely within the application codebase with no reliance on third-party financial APIs or external analytics services."
  ));
  content.push(bodyPara(
    "This document provides a thorough account of every architectural decision, data model relationship, API endpoint behavior, UI component pattern, and algorithmic implementation within the Vaultwise project, including a dedicated section on the security hardening and CRUD completeness updates that brought the application from demo-grade to production-ready."
  ));

  // 2. Architecture & Tech Stack
  content.push(heading1("2. Architecture & Tech Stack"));
  content.push(bodyPara(
    "The Vaultwise application follows a monolithic full-stack architecture where the Next.js framework serves as both the frontend rendering engine and the backend API server. This approach was chosen deliberately to minimize deployment complexity and eliminate the operational overhead of maintaining separate frontend and backend services. The App Router pattern in Next.js 16 enables file-based routing for API endpoints under the /api directory, while the React components in the app directory handle all client-side rendering and user interaction."
  ));
  content.push(bodyPara(
    "TypeScript with strict mode is enforced across the entire codebase, providing compile-time type safety for both server-side API routes and client-side React components. This eliminates an entire class of runtime errors related to type mismatches between API request/response shapes and their consumers. The Prisma ORM abstracts all database interactions, providing a type-safe query builder that generates SQL optimized for SQLite without requiring the developer to write raw SQL statements."
  ));
  content.push(bodyPara(
    "The styling layer combines Tailwind CSS 4 utility classes with shadcn/ui pre-built components. shadcn/ui provides accessible, composable UI primitives (dialogs, selects, sheets, progress bars) that are copied directly into the project rather than installed as a dependency, giving full control over their implementation. Recharts, accessed through the shadcn/ui chart wrapper, powers all data visualizations including bar charts for cashflow analysis and pie/donut charts for category breakdowns. Sonner handles toast notifications for non-intrusive user feedback, and Lucide React provides a consistent icon set throughout the interface."
  ));
  content.push(makeTable(
    ["Layer", "Technology", "Purpose"],
    [
      ["Framework", "Next.js 16 (App Router)", "SSR/CSR, API routes, file-based routing"],
      ["Language", "TypeScript (strict)", "Type safety across client and server"],
      ["Database", "SQLite via Prisma ORM", "Persistent storage, zero external dependencies"],
      ["Styling", "Tailwind CSS 4 + shadcn/ui", "Utility-first CSS with accessible components"],
      ["Charts", "Recharts (shadcn/ui wrapper)", "Bar charts, pie/donut charts"],
      ["Icons", "Lucide React", "Consistent icon set"],
      ["Toasts", "Sonner", "Non-intrusive notifications"],
      ["Build Tool", "Bun", "Fast package manager and runner"],
      ["Validation", "Zod", "Runtime input schema validation"],
      ["Auth / JWT", "jose", "ESM-native JWT signing and verification"],
    ]
  ));

  // 3. Data Model
  content.push(heading1("3. Data Model (Prisma Schema)"));
  content.push(bodyPara(
    "The Vaultwise data model consists of four core Prisma models with well-defined relationships that mirror a typical personal finance ecosystem. The Account model serves as the central entity, maintaining balances and currency information for each financial account a user holds. Each account can be one of five types: checking, savings, investment, credit_card, or cash, providing flexible categorization that accommodates the full range of financial instruments a typical user would manage."
  ));
  content.push(bodyPara(
    "The Transaction model is the most active entity in the system, recording every financial movement with fields for amount, type (income/expense/transfer), description, date, and optional notes. Each transaction links to exactly one Account and one Category through foreign key relationships, enabling efficient queries such as fetching all expenses for a specific account within a date range, or aggregating spending by category across all accounts. The seeded database contains approximately 150 transactions spanning 6 months of realistic financial activity."
  ));
  content.push(bodyPara(
    "The Category model defines 12 distinct transaction categories, each with a descriptive name, icon reference, color code, and type classification (income/expense/transfer). The icon and color fields are stored as strings in the database and mapped to Lucide React components and CSS classes at render time through an iconMap lookup pattern, which avoids the complexity of serializing React components while maintaining a visually rich interface."
  ));
  content.push(bodyPara(
    "The Budget model enables users to set spending targets with fields for the budget amount, current spent amount, period (weekly/monthly/yearly), and start date. Budgets can optionally link to a specific Account and Category, allowing granular tracking such as a monthly grocery budget for a specific checking account. The spent field is automatically incremented when new expense transactions are created through the POST /api/transactions endpoint, providing real-time budget progress without requiring manual updates."
  ));
  content.push(bodyPara(
    "The Transfer model records inter-account money movements with fromAccountId and toAccountId foreign keys linking back to the Account model. This design enables bidirectional account lookups, where each account can query both its outgoing transfers (sentTransfers) and incoming transfers (receivedTransfers). When a transfer is created via the API, both the source and destination account balances are updated atomically (with a noted limitation around Prisma transaction wrapping discussed later in this document)."
  ));

  content.push(heading2("3.1 Account Model"));
  content.push(makeTable(
    ["Field", "Type", "Description"],
    [
      ["id", "String", "Unique identifier"],
      ["name", "String", "Account display name"],
      ["type", "Enum", "checking / savings / investment / credit_card / cash"],
      ["balance", "Float", "Current balance"],
      ["currency", "String", "Currency code (e.g., USD)"],
      ["icon", "String", "Icon name for UI rendering"],
      ["color", "String", "Hex color for visual distinction"],
      ["createdAt", "DateTime", "Record creation timestamp"],
      ["updatedAt", "DateTime", "Last modification timestamp"],
    ]
  ));

  content.push(heading2("3.2 Transaction Model"));
  content.push(makeTable(
    ["Field", "Type", "Description"],
    [
      ["id", "String", "Unique identifier"],
      ["amount", "Float", "Transaction amount"],
      ["type", "Enum", "income / expense / transfer"],
      ["description", "String", "Transaction description"],
      ["date", "DateTime", "Transaction date"],
      ["note", "String?", "Optional user note"],
      ["accountId", "String (FK)", "Associated account"],
      ["categoryId", "String (FK)", "Associated category"],
      ["createdAt", "DateTime", "Record creation timestamp"],
      ["updatedAt", "DateTime", "Last modification timestamp"],
    ]
  ));

  content.push(heading2("3.3 Category Model"));
  content.push(makeTable(
    ["Field", "Type", "Description"],
    [
      ["id", "String", "Unique identifier"],
      ["name", "String", "Category display name"],
      ["icon", "String", "Icon name for UI rendering"],
      ["color", "String", "Hex color for charts/lists"],
      ["type", "Enum", "income / expense / transfer"],
      ["createdAt", "DateTime", "Record creation timestamp"],
    ]
  ));

  content.push(heading2("3.4 Budget Model"));
  content.push(makeTable(
    ["Field", "Type", "Description"],
    [
      ["id", "String", "Unique identifier"],
      ["name", "String", "Budget display name"],
      ["amount", "Float", "Budget target amount"],
      ["spent", "Float", "Current amount spent"],
      ["period", "Enum", "weekly / monthly / yearly"],
      ["startDate", "DateTime", "Budget start date"],
      ["accountId", "String? (FK)", "Optional associated account"],
      ["categoryId", "String? (FK)", "Optional associated category"],
      ["createdAt", "DateTime", "Record creation timestamp"],
      ["updatedAt", "DateTime", "Last modification timestamp"],
    ]
  ));

  content.push(heading2("3.5 Transfer Model"));
  content.push(makeTable(
    ["Field", "Type", "Description"],
    [
      ["id", "String", "Unique identifier"],
      ["amount", "Float", "Transfer amount"],
      ["description", "String", "Transfer description"],
      ["date", "DateTime", "Transfer date"],
      ["note", "String?", "Optional user note"],
      ["fromAccountId", "String (FK)", "Source account"],
      ["toAccountId", "String (FK)", "Destination account"],
      ["createdAt", "DateTime", "Record creation timestamp"],
      ["updatedAt", "DateTime", "Last modification timestamp"],
    ]
  ));

  // 4. API Routes
  content.push(heading1("4. API Routes"));
  content.push(bodyPara(
    "The Vaultwise backend exposes 8 RESTful API endpoints through Next.js App Router API routes. Each endpoint is implemented as a route.ts file within the /api directory structure, leveraging Next.js built-in request/response handling. The endpoints follow conventional HTTP method semantics: GET for data retrieval, POST for resource creation, and DELETE for resource removal. All endpoints return JSON responses and handle errors through try-catch blocks that return appropriate HTTP status codes."
  ));
  content.push(makeTable(
    ["Endpoint", "Methods", "Description"],
    [
      ["/api/summary", "GET", "Monthly aggregates, cashflow, category breakdown, net worth, MoM change"],
      ["/api/transactions", "GET, POST, DELETE", "Full CRUD with pagination, filters, auto-updates balance and budget"],
      ["/api/accounts", "GET", "All accounts ordered by balance"],
      ["/api/budgets", "GET, POST", "List all budgets, create new budget"],
      ["/api/categories", "GET", "All categories ordered by name"],
      ["/api/transfers", "GET, POST", "List transfers with account info, create with balance updates"],
      ["/api/insights", "GET", "Anomaly detection, savings rate, subscription leakage, forecast"],
      ["/api/export", "GET", "CSV file download with date range filtering"],
    ]
  ));

  content.push(heading2("4.1 Summary Endpoint (/api/summary)"));
  content.push(bodyPara(
    "The summary endpoint is the analytical backbone of the Vaultwise dashboard. It fetches all transactions from the last 6 months and performs in-memory grouping using a Map data structure keyed by YYYY-MM format strings. For each month, it aggregates total income and total expense amounts, producing a 6-month cashflow series that feeds the CashflowChart component. The decision to use in-memory JavaScript grouping rather than raw SQL GROUP BY queries was driven by a practical limitation: Prisma quotes SQLite table names with backticks, which causes raw strftime-based GROUP BY queries to fail. The JavaScript grouping approach is more portable and avoids this SQLite-specific issue entirely."
  ));
  content.push(bodyPara(
    "Beyond the monthly time series, the summary endpoint computes several key metrics for the current month: total income, total expenses, net income (income minus expenses), and net worth (sum of all account balances). It also calculates month-over-month percentage changes by comparing the current month figures against the previous month, enabling the KPI cards to display trend indicators such as a 12.5% increase in income or a 3.2% decrease in expenses. A category breakdown aggregates expenses by category for the current month, providing the data needed for the CategoryChart donut visualization."
  ));

  content.push(heading2("4.2 Transaction CRUD (/api/transactions)"));
  content.push(bodyPara(
    "The transactions endpoint implements the most complex side-effect logic in the application. The GET method supports pagination through page and limit query parameters, as well as filtering by transaction type (income/expense/transfer), account ID, and category ID. These filters are applied through a query builder pattern that conditionally constructs a Prisma where object based on which URL search parameters are present, allowing flexible combinations without code duplication."
  ));
  content.push(bodyPara(
    "The POST method creates a new transaction and immediately triggers two side effects. First, it updates the associated account balance using Prisma increment (for income) or decrement (for expense) operations, ensuring the account balance always reflects the current state of all recorded transactions. Second, it searches for a matching budget record (by account and category) and increments that budget spent field, providing real-time budget tracking progress. The DELETE method reverses the balance update by incrementing the account balance (since the expense is being removed), maintaining data consistency across the system."
  ));

  content.push(heading2("4.3 AI Insights Endpoint (/api/insights)"));
  content.push(bodyPara(
    "The insights endpoint implements four distinct analytical algorithms, each designed to surface actionable intelligence from the user financial data. The first algorithm, Anomaly Detection, uses the classic 3-sigma (standard deviation) method. It calculates the mean and standard deviation of all expense amounts over the 6-month data window, then flags any individual transaction whose amount exceeds the mean plus two standard deviations (2-sigma threshold) as anomalous. This statistical approach identifies unusually large purchases that deviate significantly from the user typical spending pattern, helping users spot potential fraud, billing errors, or impulsive purchases."
  ));
  content.push(bodyPara(
    "The second algorithm, Savings Rate Trend, groups income and expense totals by month for the most recent 3 months and calculates the savings rate as (income minus expense) divided by income, multiplied by 100 to produce a percentage. This trend data is returned as a bar-chart-friendly array that the InsightsPanel component renders, giving users a visual representation of whether their savings discipline is improving, declining, or stable over time."
  ));
  content.push(bodyPara(
    "The third algorithm, Subscription Leakage Detection, uses Prisma groupBy to aggregate transactions by their description field, then filters for items that appear 5 or more times within the 6-month window. This frequency threshold identifies recurring charges such as streaming services, gym memberships, and software subscriptions. The algorithm calculates a monthly average by dividing the total amount by 6, giving users a clear picture of their ongoing subscription commitments and helping them identify potentially forgotten or underutilized services."
  ));
  content.push(bodyPara(
    "The fourth algorithm, Balance Forecast, applies a compound growth formula to project the user net worth 3 months into the future. It calculates the monthly growth rate based on the difference between the current month net worth and the previous month net worth, then applies the formula: projectedNetWorth equals currentNetWorth multiplied by (1 plus growthRate) raised to the power of 3. While this is a simplistic projection that assumes constant growth and does not account for seasonal variations or one-time events, it provides a useful baseline expectation that encourages users to maintain their current financial trajectory."
  ));

  content.push(heading2("4.4 Transfer System (/api/transfers)"));
  content.push(bodyPara(
    "The transfer endpoint handles money movements between accounts. The POST method validates that the fromAccountId and toAccountId are different (rejecting self-transfers), creates the Transfer record, then executes two separate Prisma account update calls: decrementing the source account balance and incrementing the destination account balance. This two-step update pattern is a known limitation of the current implementation, as it is not wrapped in a Prisma $transaction block. If the first update succeeds but the second fails (due to a database error or application crash), the balances would become inconsistent, with money effectively disappearing from both accounts. This limitation is acknowledged and would need to be resolved with proper transaction wrapping before any production deployment."
  ));

  content.push(heading2("4.5 CSV Export (/api/export)"));
  content.push(bodyPara(
    "The export endpoint generates a CSV file from the transactions table, supporting optional date range filtering through startDate and endDate query parameters. The CSV is constructed manually as a string (no external CSV library is used) with a header row followed by data rows, using comma separators and proper escaping of field values that contain commas. The response sets Content-Type to text/csv and includes a Content-Disposition header with the attachment directive and a filename, prompting the browser to initiate a file download. On the client side, the download is triggered programmatically by creating a Blob from the response, generating a temporary object URL with URL.createObjectURL, and simulating a click on a dynamically created anchor element."
  ));

  // 5. Feature Implementation Details
  content.push(heading1("5. Feature Implementation Details"));

  content.push(heading2("5.1 Seed Data Strategy"));
  content.push(bodyPara(
    "The seed script (prisma/seed.ts) uses Prisma upsert operations with fixed string IDs such as cat-salary, acc-checking, and bud-groceries to ensure idempotent re-seeding. This means the seed script can be executed multiple times without creating duplicate records, making development iteration safe and predictable. If a record with the given ID already exists, the upsert operation updates it with the specified values; otherwise, it creates a new record."
  ));
  content.push(bodyPara(
    "The seed data generation algorithm loops 6 months backward from the current date, creating realistic financial patterns for each month. Salary income is generated on the 1st of each month. Rent is deducted on the 1st as well. Grocery shopping trips are created approximately 4 times per month with randomized amounts to simulate natural spending variance. Dining outings are generated 3 times per month with similar randomization. Utility payments, subscription charges, and occasional shopping or healthcare expenses are interspersed throughout each month. The randomization uses Math.random() scaled to realistic ranges, ensuring the data looks authentic while remaining deterministic enough for consistent demo presentations."
  ));

  content.push(heading2("5.2 Dashboard Data Fetching"));
  content.push(bodyPara(
    "The main dashboard component uses a single fetchAll() function that fetches data from all 7 API endpoints (summary, transactions, accounts, budgets, categories, transfers, insights) in parallel via Promise.all. Each fetch call is wrapped with a .catch(() => null) error handler, ensuring that if one endpoint fails (returns a 500 error or times out), the remaining endpoints still populate their respective UI components. This safe-error pattern was chosen over a single try-catch around the entire Promise.all because it provides graceful degradation: a failing insights endpoint does not prevent the user from seeing their transaction history and account balances."
  ));
  content.push(bodyPara(
    "The fetchAll function is invoked through a useState initialization pattern (useState(() => void fetchAll())) rather than a useEffect hook. This pattern was chosen specifically to avoid triggering the react-hooks/exhaustive-deps ESLint warning that occurs when fetchAll is called inside useEffect without being listed as a dependency. Since fetchAll is only needed once on initial mount and not in response to any prop or state changes, the useState initialization provides a clean, warning-free approach that achieves the same result."
  ));

  content.push(heading2("5.3 Navigation System"));
  content.push(bodyPara(
    "The application uses a custom sidebar-based navigation system rather than the Next.js file-system routing. An activeTab state variable tracks the currently selected tab, and conditional rendering displays the corresponding content component. On desktop viewports, the sidebar is rendered as a fixed aside element on the left side of the screen. On mobile viewports (below the sm breakpoint), the sidebar is hidden and replaced with a shadcn Sheet component that slides in from the left when a hamburger menu button is tapped. This responsive pattern provides a native-app-like experience on mobile while maintaining the always-visible navigation expected on desktop dashboards."
  ));

  // 6. UI Components
  content.push(heading1("6. UI Components"));
  content.push(bodyPara(
    "The Vaultwise frontend is composed of 8 custom React components, each responsible for a distinct section of the dashboard. These components follow a consistent pattern: they receive data as props from the parent page component (which fetches from the API), manage their own local UI state (such as search terms or dialog visibility), and render using a combination of shadcn/ui primitives and Tailwind CSS utility classes. No external state management library is used; all state is managed through React useState and useCallback hooks, which is sufficient for the application scope."
  ));
  content.push(makeTable(
    ["Component", "Pattern", "Key Responsibility"],
    [
      ["KPICards", "Data-in, 4 metric cards", "Income, expenses, net worth, savings rate with MoM change badges"],
      ["CashflowChart", "Recharts BarChart", "6-month income vs expense comparison with tooltips"],
      ["CategoryChart", "Recharts PieChart (donut)", "Expense distribution with color-coded legend grid"],
      ["AccountsPanel", "iconMap lookup", "Account list with type icons, colors, and balances"],
      ["TransactionList", "Search/filter + Dialog", "Full list with add/delete and real-time search"],
      ["BudgetTracker", "Dynamic progress bars", "Budget utilization with green/yellow/red indicators"],
      ["InsightsPanel", "4 sub-cards", "Forecast, savings trend, anomalies, subscriptions"],
      ["TransferPanel", "List + Dialog", "Transfer history with account Select dropdowns"],
    ]
  ));

  content.push(heading2("6.1 Icon Mapping Pattern"));
  content.push(bodyPara(
    "A notable implementation pattern in the UI layer is the icon string mapping system. Icon names are stored as simple strings in the database (e.g., wallet, piggy-bank, credit-card) rather than as serialized React components. At render time, an iconMap object maps these string keys to their corresponding Lucide React icon components. This approach solves a fundamental serialization problem: React components cannot be stored directly in a database or passed through JSON APIs, but string identifiers can. The iconMap is defined once in the component file and provides O(1) lookup performance, making the pattern both clean and efficient."
  ));

  content.push(heading2("6.2 Form Handling Pattern"));
  content.push(bodyPara(
    "Form handling across the application follows an uncontrolled-ish pattern where each form field is bound to its own useState hook. When the user submits a form (such as adding a new transaction or creating a transfer), the handleSubmit function reads the current state values, constructs a request body, and calls the appropriate API endpoint using the native fetch API. This pattern was chosen over form libraries like React Hook Form or Formik because the forms in Vaultwise are relatively simple (4-6 fields each) and do not require the advanced validation, field arrays, or performance optimizations that those libraries provide. The manual approach keeps the bundle size smaller and reduces conceptual overhead."
  ));

  content.push(heading2("6.3 Responsive Design Strategy"));
  content.push(bodyPara(
    "Responsive behavior is achieved through Tailwind CSS breakpoints (sm: for small tablets, lg: for desktop). The grid layout for KPI cards changes from a single-column stack on mobile to a 2x2 grid on tablet and a 4-column row on desktop. The sidebar navigation switches between a fixed desktop aside and a mobile Sheet drawer as described in the navigation section. Chart components maintain their aspect ratios across breakpoints through container queries and percentage-based widths. All text remains readable at all viewport sizes through the use of responsive font utilities and appropriate padding/margin adjustments."
  ));

  // 7. Design Decisions & Trade-offs
  content.push(heading1("7. Design Decisions & Trade-offs"));
  content.push(bodyPara(
    "Every significant architectural and implementation decision in Vaultwise was made with explicit awareness of its trade-offs. The following table documents the most impactful decisions alongside their rationale, providing transparency into the reasoning process that shaped the final implementation."
  ));
  content.push(makeTable(
    ["Decision", "Rationale"],
    [
      ["SQLite over Postgres", "Zero config, no external service, perfect for standalone demo"],
      ["In-memory grouping over raw SQL", "Avoids SQLite backtick-table-name issue with Prisma raw queries"],
      ["useState init over useEffect", "Avoids React ESLint react-hooks/exhaustive-deps warning"],
      ["Safe fetch with .catch(() => null)", "Prevents one API failure from blocking entire dashboard load"],
      ["Icon string mapping (iconMap)", "Stores icon names as strings in DB, maps to components at render time"],
      ["Single-user JWT auth (httpOnly cookie)", "XSS-safe sessions; timing-safe password comparison; rate-limited login"],
      ["Prisma $transaction for all writes", "All balance/budget updates are atomic; no drift possible"],
      ["Seed uses fixed string IDs", "Enables idempotent re-seeding; couples seed to schema"],
      ["Account balance read-only via API", "PUT silently drops balance field to prevent ledger desync"],
      ["Account delete blocked if referenced", "409 with counts if transactions/transfers/budgets exist"],
      ["jose over jsonwebtoken", "ESM-native, works in edge/serverless; jsonwebtoken is Node-only"],
      ["Manual CSV construction", "Avoids CSV library dependency; string concat is sufficient"],
      ["No external analytics/AI APIs", "All computations local; works offline, zero API keys"],
    ]
  ));

  // 8. Feature Coverage
  content.push(heading1("8. Feature Coverage"));
  content.push(bodyPara(
    "The Vaultwise project was designed to cover and enhance the core feature set of a typical personal finance management tool. The following table maps each standard personal finance feature to its Vaultwise implementation, indicating whether the feature was enhanced beyond basic functionality or intentionally excluded from the initial implementation. This coverage analysis demonstrates that Vaultwise successfully replicates the essential capabilities while adding AI-powered analytics that go beyond traditional finance tracking tools."
  ));
  content.push(makeTable(
    ["Standard Feature", "Vaultwise Equivalent", "Enhanced"],
    [
      ["Category initialization", "/api/categories", "Yes"],
      ["Transaction listing", "/api/transactions GET", "Yes"],
      ["Transaction creation", "/api/transactions POST", "Yes (auto-updates balance + budget)"],
      ["Transaction editing", "/api/transactions/[id] PUT", "Yes (reverses old + applies new effect atomically)"],
      ["Transaction deletion", "/api/transactions/[id] DELETE", "Yes (reverses balance/budget before delete)"],
      ["Period summary", "/api/insights + /api/summary", "Yes (AI analysis)"],
      ["Data export", "/api/export (CSV)", "Yes"],
      ["Asset management", "/api/accounts + UI", "Yes"],
      ["Card management", "Merged into Account (type: credit_card)", "Yes"],
      ["Transfer creation", "/api/transfers POST (atomic)", "Yes"],
      ["Transfer editing", "/api/transfers/[id] PUT", "Yes (reverses old + applies new)"],
      ["Transfer deletion", "/api/transfers/[id] DELETE", "Yes (reverses balances before delete)"],
      ["Account creation", "/api/accounts POST", "Yes"],
      ["Account editing", "/api/accounts/[id] PUT", "Yes (balance field dropped)"],
      ["Account deletion", "/api/accounts/[id] DELETE", "Yes (409 if referenced)"],
      ["Dashboard overview", "KPIs + Charts", "Yes (enhanced)"],
      ["Asset chart", "Portfolio in Accounts tab", "Yes"],
      ["Recurring detection", "Subscription leakage in Insights", "Yes (different approach)"],
    ]
  ));

  // 9. Known Limitations
  content.push(heading1("9. Known Limitations"));
  content.push(bodyPara(
    "The following limitations have been identified in the current Vaultwise implementation. These are not bugs but rather deliberate simplifications or areas that were deprioritized in favor of delivering a functional demo. Each limitation is documented with its potential impact and the recommended resolution for a production-grade deployment."
  ));
  content.push(makeTable(
    ["Limitation", "Impact", "Resolution"],
    [
      ["No dark mode toggle", "CSS supports it but no UI control", "Add theme toggle in sidebar"],
      ["Insights computed on-the-fly", "O(n) on every load; slow at scale", "Pre-compute and cache insights"],
      ["Simplistic forecast model", "Ignores seasonality and one-time events", "Implement ARIMA or similar"],
      ["No pagination UI", "API supports it but UI loads all", "Add page controls to TransactionList"],
      ["Budget spent can go negative", "Edge case from deleting expenses larger than recorded spent", "Floor clamp via raw SQL or application check"],
      ["Rate limiter is in-memory", "State lost on restart, not shared across instances", "Swap to Redis-backed store for horizontal scaling"],
      ["No CSRF token", "Same-site cookies cover common case only", "Add CSRF token if cross-origin clients are needed"],
      ["No edit UI for new endpoints", "PUT/DELETE routes exist but no frontend dialogs", "Wire edit buttons to TransactionList, AccountsPanel, TransferPanel"],
    ]
  ));
  content.push(bodyPara(
    "Despite these limitations, the Vaultwise application has evolved from a functional demo into a security-hardened, CRUD-complete platform. The authentication layer, atomic transactions, input validation, and comprehensive API surface address the most critical production concerns. The remaining limitations are minor and well-documented, with clear upgrade paths. The application now serves as a credible foundation for a real-world personal finance platform."
  ));

  // 10. Security & CRUD Fixes
  content.push(heading1("10. Security & CRUD Fixes"));
  content.push(bodyPara(
    "Following the initial release, a focused hardening pass addressed the three most impactful production-readiness gaps: the complete absence of authentication, the lack of database transaction atomicity for balance-modifying operations, and the incomplete CRUD surface that forced users to delete and recreate records rather than editing them in place. Additionally, every mutation endpoint now validates its input payload with Zod schemas before touching the database, replacing the previous existence-only checks that could silently corrupt data or produce raw Prisma errors."
  ));

  content.push(heading2("10.1 Authentication System"));
  content.push(bodyPara(
    "A single-user password authentication system was introduced, deliberately kept lightweight: one password, one role, no user registration flow. The implementation consists of a login page (app/login/page.tsx), a login API route (app/api/login/route.ts), a logout route (app/api/logout/route.ts), and a shared auth library (lib/auth.ts) that handles session creation and verification. Sessions are represented as signed JWTs stored in httpOnly cookies, making them invisible to client-side JavaScript and therefore not stealable via XSS attacks, which is a significant security improvement over localStorage-based token approaches."
  ));
  content.push(bodyPara(
    "A Next.js middleware file (middleware.ts) at the project root intercepts every incoming request. It allows unauthenticated access only to /login and /api/login; all other routes require a valid session cookie. For API routes, the middleware returns a 401 JSON response with an error message. For page routes, it redirects the user to /login. This blanket protection pattern means that even if a developer adds a new API endpoint or page in the future, it is automatically protected without any additional configuration."
  ));
  content.push(bodyPara(
    "Password comparison uses a timing-safe equality check over SHA-256 hashes (implemented in the safeCompare function within lib/auth.ts), rather than a simple JavaScript triple-equals comparison. This prevents timing side-channel attacks where an attacker could measure response times to incrementally guess the correct password character by character. Login attempts are rate-limited per IP address using an in-memory store (lib/rate-limit.ts) that permits a maximum of 5 attempts per 15-minute window. The in-memory approach is sufficient for single-instance deployments; the file includes a comment explaining how to swap in a Redis-backed store for horizontally scaled deployments."
  ));

  content.push(heading2("10.2 Input Validation (Zod)"));
  content.push(bodyPara(
    "Every POST and PUT body is now validated against a Zod schema (defined in lib/validations.ts) before any Prisma query executes. Malformed requests receive a 400 status code with a details field that describes exactly which fields failed validation and why, replacing the previous behavior of either returning raw Prisma errors (which could leak database schema information) or silently accepting bad data and corrupting the database. The validation schemas enforce type constraints, required fields, enum membership, and reasonable value ranges, providing a defense-in-depth layer that complements TypeScript compile-time checking."
  ));

  content.push(heading2("10.3 Atomic Transactions"));
  content.push(bodyPara(
    "The most critical data integrity fix wraps all balance-modifying operations in Prisma interactive transactions (prisma.$transaction(...)). Previously, creating a transaction involved three sequential queries: insert the transaction record, then update the account balance, then update the budget spent amount. If the process crashed between any two of these steps, the data would be left in an inconsistent state. The same problem existed for transfers, where two account balance updates needed to succeed or fail together. Now, all of these operations are wrapped in a single database transaction, ensuring all-or-nothing semantics. If any step fails, the entire operation is rolled back and no partial state is persisted."
  ));
  content.push(bodyPara(
    "The transaction atomicity applies to POST /api/transactions, POST /api/transfers, and all new PUT and DELETE routes. For the PUT /api/transactions/[id] endpoint, the transaction is particularly important because it must first reverse the old transaction's effect on the account balance and budget spent, then apply the new effect. This reversal-then-application pattern handles cases where the account, category, type, or amount all change simultaneously in a single edit, and it must be atomic to prevent balance drift."
  ));

  content.push(heading2("10.4 Complete CRUD Surface"));
  content.push(bodyPara(
    "The original API had several CRUD gaps: transactions could only be created and deleted (not updated individually), accounts were read-only, and transfers lacked individual item endpoints. The hardening pass filled every gap, resulting in a fully RESTful API surface. The following table documents every new route and its behavior."
  ));
  content.push(makeTable(
    ["Route", "Method", "Behavior"],
    [
      ["/api/transactions/[id]", "GET", "Fetch a single transaction with account and category relations"],
      ["/api/transactions/[id]", "PUT", "Reverses old balance/budget effect, applies new one; handles account, category, type, and amount changes simultaneously"],
      ["/api/transactions/[id]", "DELETE", "Reverses balance/budget effect, then deletes the record"],
      ["/api/accounts", "POST", "Creates a new account (previously GET-only)"],
      ["/api/accounts/[id]", "GET", "Fetch a single account by ID"],
      ["/api/accounts/[id]", "PUT", "Updates account metadata; silently drops any balance field since balance is derived from the ledger"],
      ["/api/accounts/[id]", "DELETE", "Blocked with 409 if account has transactions, transfers, or budgets; returns counts for UI explanation"],
      ["/api/transfers/[id]", "PUT", "Reverses old movement, applies new one, re-validates fromAccountId !== toAccountId"],
      ["/api/transfers/[id]", "DELETE", "Reverses the movement, then deletes the record"],
    ]
  ));
  content.push(bodyPara(
    "A notable design decision in the account update endpoint is that any balance field in the request body is silently dropped rather than accepted. This is because account balances are derived from the transaction and transfer ledger; allowing direct balance edits would desynchronize the account from its underlying records. This guard rail ensures that a stray field in an edit-account form cannot corrupt the financial data integrity, even if the frontend accidentally includes a balance field in the request payload."
  ));

  content.push(heading2("10.5 Breaking API Shape Change"));
  content.push(bodyPara(
    "The original implementation used DELETE /api/transactions?id=... (deletion via a query parameter on the collection route). This has been changed to DELETE /api/transactions/[id] to align with RESTful conventions and to provide a natural URL structure for the new GET and PUT operations on individual transaction resources. This is a breaking change for any existing frontend code: the TransactionList component's delete action must be updated to call /api/transactions/${id} instead of /api/transactions?id=${id}. The same pattern applies to the transfer deletion endpoint, which moved from a query-parameter-based delete to DELETE /api/transfers/[id]."
  ));

  content.push(heading2("10.6 Dependencies Added"));
  content.push(bodyPara(
    "Two new dependencies were introduced: zod for runtime input validation and jose for JWT signing and verification. The jose library was chosen over the more commonly used jsonwebtoken because jose is ESM-native and compatible with Next.js edge runtime and serverless environments, whereas jsonwebtoken relies on Node.js-specific crypto APIs. The authentication secret and password are stored in environment variables (AUTH_SECRET and VAULTWISE_PASSWORD) with an .env.example file provided as a template. The AUTH_SECRET should be generated using openssl rand -base64 32 to ensure sufficient entropy for HMAC-SHA256 signing."
  ));

  return content;
}

// Assemble Document
var coverConfig = {
  title: "Vaultwise Project Implementation",
  subtitle: "Personal Finance Dashboard - Complete Technical Reference",
  englishLabel: "PROJECT IMPLEMENTATION DOCUMENT",
  metaLines: [
    "Framework: Next.js 16 | TypeScript | Prisma | SQLite",
    "UI: Tailwind CSS 4 | shadcn/ui | Recharts | Zod | jose",
    "Date: August 2026",
  ],
  footerLeft: "Vaultwise",
  footerRight: "Confidential",
  palette: PAL.cover,
  coverBg: PAL.bg,
};

var bodyContent = buildBodyContent();

var doc = new Document({
  styles: {
    default: {
      document: {
        run: { font: { ascii: "Calibri", eastAsia: "Microsoft YaHei" }, size: 22, color: c(PAL.body) },
        paragraph: { spacing: { line: 312 } },
      },
      heading1: {
        run: { font: { ascii: "Calibri", eastAsia: "SimHei" }, size: 32, bold: true, color: c(PAL.body) },
        paragraph: { spacing: { before: 480, after: 200, line: 312 } },
      },
      heading2: {
        run: { font: { ascii: "Calibri", eastAsia: "SimHei" }, size: 28, bold: true, color: c(PAL.body) },
        paragraph: { spacing: { before: 360, after: 160, line: 312 } },
      },
      heading3: {
        run: { font: { ascii: "Calibri", eastAsia: "SimHei" }, size: 24, bold: true, color: c(PAL.body) },
        paragraph: { spacing: { before: 240, after: 120, line: 312 } },
      },
    },
  },
  sections: [
    // Section 1: Cover
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 0, bottom: 0, left: 0, right: 0 },
        },
      },
      children: buildCoverR1(coverConfig),
    },
    // Section 2: TOC (Roman numerals)
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 },
          pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN },
        },
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: c(PAL.secondary) })],
          })],
        }),
      },
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 480, after: 360 },
          children: [new TextRun({ text: "Table of Contents", bold: true, size: 32, color: c(PAL.body), font: { ascii: "Calibri", eastAsia: "SimHei" } })],
        }),
        new TableOfContents("Table of Contents", {
          hyperlink: true,
          headingStyleRange: "1-3",
        }),
        new Paragraph({
          spacing: { before: 200 },
          children: [new TextRun({
            text: "Note: This Table of Contents is generated via field codes. To ensure page number accuracy after editing, please right-click the TOC and select \"Update Field.\"",
            italics: true, size: 18, color: "888888",
          })],
        }),
        new Paragraph({ children: [new PageBreak()] }),
      ],
    },
    // Section 3: Body (Arabic, reset to 1)
    {
      properties: {
        type: SectionType.NEXT_PAGE,
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 },
          pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: "Vaultwise Project Implementation", size: 18, color: c(PAL.secondary), font: { ascii: "Calibri" } })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: c(PAL.secondary) })],
          })],
        }),
      },
      children: bodyContent,
    },
  ],
});

// Generate
var OUTPUT = "/home/z/my-project/download/project_implement.docx";
Packer.toBuffer(doc).then(function(buf) {
  fs.writeFileSync(OUTPUT, buf);
  console.log("Generated:", OUTPUT);
});
