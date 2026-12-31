"""Builds NuvertOS_Role_Wise_User_Guide.pdf in the project root.

Run:  python scripts/generate_role_guide.py
Page access is read from src/config/navigation.ts, so the menu lists always
match the app. Needs: pip install reportlab
"""

import re
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "NuvertOS_Role_Wise_User_Guide.pdf"
PASSWORD = "Hospital@2026"

SA, HA, DR, RC, NU, AC, PH, LT = (
    "Super Admin", "Hospital Admin", "Doctor", "Receptionist",
    "Nurse", "Accountant", "Pharmacist", "Lab Technician",
)
ADMINS = (SA, HA)

ROLES = [
    (SA, "cio@nuvertos.health", "Kavita R. Deshmukh",
     "Poore system ka malik. Har module, har page, aur system level settings (branches, roles, forms, rules, integrations, audit logs)."),
    (HA, "admin@nuvertos.health", "Dr. Vikramaditya Singhal",
     "Hospital ka rozana operation: front desk se billing tak, staff, masters aur reports."),
    (DR, "cardiology@nuvertos.health", "Dr. Arvind Subramaniam",
     "OPD consultation, clinical chart, prescription, lab/radiology order, IPD round, OT aur discharge."),
    (RC, "frontdesk@nuvertos.health", "Sneha K. Varma",
     "Patient registration, appointment, queue, admission, health card aur payment collection."),
    (NU, "nurse.ccu@nuvertos.health", "Sister Marykutty Thomas",
     "Vitals, nursing notes, ICU charting, beds/wards, sample collection, indent aur discharge clearance."),
    (AC, "accounts@nuvertos.health", "Ramesh P. Kulkarni",
     "Billing, payment, refund, deposit, finance, insurance/TPA claims aur financial reports."),
    (PH, "pharmacy@nuvertos.health", "Deepak S. Joshi",
     "Medicine master, counter sale, purchase, stock, expiry, indent aur prescription dispense."),
    (LT, "lab@nuvertos.health", "Pooja V. Patil",
     "Lab request se report tak, radiology scan aur blood bank."),
]

# Daily working, step by step.
FLOWS = {
    SA: [
        "Login karke Main Dashboard par poore hospital ki summary dekhein.",
        "Settings > Branches & Units me naya branch jodein; wahi branch header ke selector me aa jata hai.",
        "Settings > Departments, Services, Rooms, Beds, Vitals Master set karein.",
        "Settings > User Access me user records banayein aur Roles & Permission Matrix dekhein.",
        "Dynamic Form Builder, Field Master, System Rules aur Integrations configure karein.",
        "Audit Trail & Logs se changes ki jaanch karein aur export karein.",
    ],
    HA: [
        "Dashboard, Operational aur Financial dashboard se din ki shuruaat karein.",
        "Unconfirmed Appointments confirm ya decline karein, phir Queue par nazar rakhein.",
        "Staff > Attendance, Leave Approvals aur Shift Management sambhalein.",
        "Ward/Bed status aur Discharge Approvals dekhein.",
        "Billing aur Accounts Closing check karein.",
        "Reports section se OPD, IPD, Revenue, Occupancy report dekh kar CSV/print nikalein.",
    ],
    DR: [
        "OPD Flowboard kholein, apna naam filter karein aur patient ko consultation stage me le jayein.",
        "OPD Visits ya Clinical Chart se patient kholein; consultation likh kar draft save ya Sign & Lock karein.",
        "Vitals aur Clinical Notes (SOAP) dekhein ya likhein.",
        "Prescription issue karein; allergy conflict par warning aati hai, out-of-stock/expired dawa disabled rehti hai.",
        "Lab > Test Requests aur Radiology Requests se order bhejein; report release hone par Lab Reports me padhein.",
        "IPD me ICU Charting, Patient Transfers, Surgery Scheduling karein.",
        "Discharge Summary finalize karein aur Discharge Approvals me Doctor clearance dein.",
    ],
    RC: [
        "Register Patient se naya patient banayein; UHID apne aap milta hai.",
        "Appointments ya Calendar se slot book karein (double booking aur past date rok di jati hai).",
        "Unconfirmed requests ko call karke confirm karein.",
        "Patient aane par Queue me Check In karein aur token call karein.",
        "Zarurat par Advance Booking, Health Card aur Virtual Clinic booking karein.",
        "IPD ke liye New Admission: patient, khali bed aur deposit chunein. Bed occupied ho jata hai.",
        "Bill Estimate banayein, Payment Collection se paisa lein aur Receipt print karein.",
        "Patient Feedback record karein.",
    ],
    NU: [
        "Bed Roster / Bed Management se ward ki stithi dekhein aur bed status badlein.",
        "Admitted patient ke Vitals record karein aur Nursing Notes likhein.",
        "ICU Charting me observations, ventilator settings aur infusions chart karein.",
        "Consent form banayein aur patient se signature pad par sign karwayein.",
        "Sample Collection me sample collect karke barcode label print karein.",
        "Department Indent raise karein (issue Pharmacy karti hai) aur bachi dawa Indent Returns se bhejein.",
        "Discharge Approvals me Nursing aur Pharmacy clearance tick karein.",
    ],
    AC: [
        "Billing Dashboard se naya bill banayein (tax, discount, part payment).",
        "Payment Collection me full/part payment lein; due se zyada amount accept nahi hota.",
        "Deposits, Discounts aur Refunds manage karein.",
        "Insurance: Pre-Authorization bhejein, Claims me query/approve/reject, phir Settlement post karein.",
        "Discharge Approvals me Accounts clearance dein (due baaki ho to pehle collect karein).",
        "Expense, Petty Cash, Bulk Settlement, MOU aur Doctor Payouts sambhalein.",
        "Shaam ko Accounts Closing karein, phir Revenue, GST aur MIS report nikalein.",
    ],
    PH: [
        "Pharmacy Dashboard par aaj ki sale, stock alert aur open purchase order dekhein.",
        "Prescription Management me doctor ki prescription ko Dispensed mark karein.",
        "Medicine Sales (POS) se bill banayein; stock apne aap ghatta hai.",
        "Purchase Management: order banayein, approve karein, batch/expiry ke saath stock receive karein.",
        "Stock count adjust karein, Expiry Tracking se supplier ko return debit note banayein.",
        "Department Indents issue karein, Transfers aur Returns process karein.",
    ],
    LT: [
        "Laboratory Dashboard par pending aur critical kaam dekhein.",
        "Test Requests me nayi request banayein ya doctor ki request dekhein.",
        "Sample Collection me collect aur receive karein, barcode print karein.",
        "Laboratory Results me value bharein, draft save ya Authorize & Release karein.",
        "Lab Reports se report print ya PDF save karein.",
        "Radiology Requests me scan done mark karein aur Imaging Report likhein.",
        "Blood Bank: donor register, bag inventory, requisition cross-match aur issue karein.",
    ],
}

# route -> (common description, {role: extra/different description})
PAGES = {
    "/dashboard": ("Role ke hisab se summary aur shortcuts.", {}),
    "/dashboard/operational": ("Ward occupancy, consultants aur surgeries ka live view.", {}),
    "/dashboard/financial": ("Billing, outstanding, claims aur payment modes.", {}),
    "/dashboard/departments": ("Departments search karke unka load dekhein.", {}),
    "/patients": ("Search, filter, CSV export, record kholna, visit book karna.", {NU: "Search, filter, CSV export aur patient record kholna."}),
    "/patients/new": ("Naya patient register karein; validation aur duplicate check hota hai.", {}),
    "/patients/NU-2026-401928": ("Patient ki history, billing, claims, reports aur print.", {
        DR: "History, reports aur print; visit aur note add karein.",
        NU: "History, reports aur print; note add karein.",
        RC: "History aur billing dekhein, visit add karein, print.",
    }),
    "/appointments": ("Book, confirm, check in, call in, complete, cancel, export.", {}),
    "/appointments/calendar": ("Week-wise calendar, doctor filter, khali slot par booking.", {}),
    "/appointments/unconfirmed": ("Web/phone requests ko confirm ya decline karein.", {}),
    "/appointments/scheduled": ("Scheduled visits search/export aur nayi booking.", {}),
    "/queue": ("Token check in, call, finish ya skip; department filter.", {}),
    "/bookings": ("Saari bookings search, filter, export.", {}),
    "/advance-booking": ("90 din tak aage ki booking deposit ke saath; upcoming booking cancel.", {}),
    "/appointments/virtual-clinic": ("Jitsi video call, patient link copy/WhatsApp.", {DR: "Video call shuru, patient ko link bhejna aur consultation notes save."}),
    "/feedback": ("Patient feedback record, filter, export.", {}),
    "/health-cards": ("Card issue (paid invoice banta hai), search, download, cancel.", {}),
    "/opd/flowboard": ("Confirmed patient check in karke 5 stages me aage badhayein.", {}),
    "/opd/visits": ("OPD visits search, filter, sort, export.", {DR: "Visits search/filter/export aur Consult se chart kholna."}),
    "/clinical": ("Patient search karke Vitals, Notes aur Patient 360 par jayein.", {}),
    "/clinical/vitals": ("BMI ke saath vitals record karein, history dekhein.", {}),
    "/clinical/notes": ("Templates se SOAP notes likhein, purane notes padhein.", {}),
    "/clinical/icu": ("ICU observations, ventilator settings, infusion start/stop.", {}),
    "/prescriptions": ("E-prescription issue aur print.", {PH: "Prescription dekhein aur Dispensed mark karein."}),
    "/clinical/consent": ("Consent form banayein, sign karwayein, print.", {}),
    "/discharge": ("Discharge summary draft/finalize aur print.", {NU: "Discharge summary ka draft banayein aur print."}),
    "/ipd": ("Admitted patients search, export, record, transfer, discharge.", {}),
    "/ipd/admission": ("Current admissions, category, MLC aur deposit dekhein/export.", {}),
    "/ipd/admission/new": ("Khali bed par patient admit karein, deposit record karein.", {}),
    "/wards": ("Ward-wise occupancy; ward ke beds ya roster kholein.", {}),
    "/wards/rooms": ("Rooms, tariff aur occupancy search/export.", {}),
    "/wards/beds": ("Beds search/export aur status management kholna.", {}),
    "/wards/roster": ("Bed map, bed status badalna, bed se admit ya transfer.", {DR: "Bed map dekhein.", RC: "Bed map dekhein aur bed se admit karein."}),
    "/ipd/transfers": ("Patient ko dusre bed par shift karein, history dekhein.", {}),
    "/discharge/approvals": ("Saare department clearance tick karke discharge; bed khali ho jata hai.", {
        DR: "Doctor clearance dein.", NU: "Nursing aur Pharmacy clearance dein.", AC: "Accounts (zero due) clearance dein.",
    }),
    "/operation-theatre": ("OT stats, suite status, surgery ko next step par le jayein.", {}),
    "/operation-theatre/calendar": ("Date-wise OT schedule.", {}),
    "/operation-theatre/rooms": ("Suite status; cleaning/ready mark karein.", {}),
    "/operation-theatre/surgeries": ("Surgery book (clash check), advance, cancel, export.", {}),
    "/billing": ("Bill banayein (tax, discount, part payment), print, export.", {}),
    "/billing/estimates": ("Estimate banayein, print, delete.", {}),
    "/billing/payments": ("Full/part payment collect karke receipt print.", {}),
    "/billing/receipts": ("Har payment ki receipt search aur reprint.", {}),
    "/billing/refunds": ("Refund request, approve/reject, print.", {}),
    "/billing/deposits": ("Deposit record karein, unpaid bill me adjust karein.", {}),
    "/billing/discounts": ("Concession lagayein, log dekhein.", {}),
    "/finance/accounts-closing": ("Shift closing, cash variance remark ke saath, history, print.", {}),
    "/finance/expenses": ("Expense add, approve, paid mark, export.", {}),
    "/finance/petty-cash": ("Cash issue/top-up, balance limit check, export.", {}),
    "/finance/settlements": ("Settlement batch add aur bank reference se reconcile.", {}),
    "/finance/mou": ("Corporate MOU add, view, renew, print.", {}),
    "/finance/payouts": ("Doctor payout disburse, voucher print, export.", {}),
    "/pharmacy": ("Aaj ki sale, stock alert, open PO, shortcuts.", {}),
    "/pharmacy/medicines": ("Medicine add, edit, filter, export.", {}),
    "/pharmacy/sales": ("Counter sale; expired/out-of-stock block, discount, bill reprint.", {}),
    "/pharmacy/purchases": ("Purchase order create, approve/cancel, stock receive, print.", {}),
    "/pharmacy/suppliers": ("Supplier add aur verify.", {}),
    "/inventory/stock": ("Stock filter aur counted stock adjust.", {}),
    "/inventory/expiry": ("Expiry window filter, supplier return debit note.", {}),
    "/inventory/indents": ("Indent raise aur issue (issue par stock ghatta hai).", {NU: "Indent raise karein (issue Pharmacy karti hai)."}),
    "/inventory/transfers": ("Stock transfer, receive, gate pass print.", {}),
    "/inventory/returns": ("Return raise, restock ya reject.", {NU: "Ward se return raise karein."}),
    "/laboratory": ("Counts, critical alerts, recent requests.", {}),
    "/laboratory/tests": ("Test directory add, edit, delete.", {DR: "Test directory browse karein."}),
    "/laboratory/requests": ("Request raise, search, export, pending cancel.", {}),
    "/laboratory/samples": ("Sample collect/receive aur barcode print.", {NU: "Sample collect karke barcode print karein."}),
    "/laboratory/results": ("Result bharein, draft, authorize aur release.", {}),
    "/laboratory/reports": ("Released report print / Save as PDF.", {}),
    "/radiology/requests": ("Imaging order banayein, scan done mark karein.", {DR: "Imaging order banayein."}),
    "/radiology/reports": ("Images aur report dekhein, likhein, amend, print.", {NU: "Images aur report dekhein, print."}),
    "/blood-bank": ("Blood group wise stock.", {}),
    "/blood-bank/inventory": ("Bag add/discard, filter, export.", {}),
    "/blood-bank/donors": ("Donor register aur donation record.", {}),
    "/blood-bank/requests": ("Requisition raise/cancel, cross-match aur issue.", {DR: "Requisition raise/cancel.", NU: "Requisition raise/cancel."}),
    "/insurance": ("Claim stats aur open files.", {}),
    "/insurance/companies": ("Insurance company add, status toggle, export.", {}),
    "/insurance/tpa": ("TPA add, status toggle, export.", {}),
    "/insurance/pre-authorization": ("Patient chun kar pre-auth/claim submit karein.", {}),
    "/insurance/claims": ("Query, reply, approve, reject, settle, print.", {}),
    "/insurance/settlements": ("Settlement post karein; unpaid bill me adjust hota hai.", {}),
    "/reports": ("Overview aur report links.", {PH: "Non-financial overview.", LT: "Non-financial overview."}),
    "/reports/patients": ("Patient report: search, date range, CSV, print.", {}),
    "/reports/opd": ("OPD report: date range, CSV, print.", {}),
    "/reports/ipd": ("IPD report: search, CSV, print.", {}),
    "/reports/revenue": ("Revenue report: date range, CSV, print.", {}),
    "/reports/occupancy": ("Bed occupancy report: CSV, print.", {}),
    "/reports/discharge": ("Discharge aur length-of-stay report (discharge hone ke baad data aata hai).", {}),
    "/reports/mis": ("Hospital indicators, CSV, print.", {}),
    "/reports/gst": ("GST report: date range, CSV, print.", {}),
    "/reports/payouts": ("Doctor payout ledger (TDS ke saath), CSV, print.", {}),
    "/staff": ("Staff directory, onboard, edit, export.", {}),
    "/staff/doctors": ("Doctor add, edit, delete.", {}),
    "/staff/nurses": ("Nurse add, edit, duty status.", {}),
    "/staff/shifts": ("Week roster, staff assign/remove, copy week, export.", {}),
    "/staff/attendance": ("Date-wise check in/out, absent mark, export.", {}),
    "/staff/leaves": ("Leave apply, approve, reject.", {}),
    "/settings/hospital": ("Hospital profile (printed reports par dikhta hai).", {}),
    "/settings/branches": ("Branches manage karein.", {}),
    "/settings/departments": ("Department master add/edit/toggle.", {}),
    "/settings/services": ("Services aur pricing.", {}),
    "/settings/packages": ("Health packages.", {}),
    "/settings/surgeries": ("Surgery master.", {}),
    "/settings/rooms": ("Room/ward master.", {}),
    "/settings/beds": ("Bed master (occupied bed protected).", {}),
    "/settings/roles": ("Permission matrix (abhi sirf record; neeche 'Limitations' dekhein).", {}),
    "/settings/users": ("User accounts manage.", {}),
    "/settings/print-templates": ("Paper size, disclaimer, preview, print.", {}),
    "/settings/prescription-templates": ("Prescription protocols aur unki medicines.", {}),
    "/settings/forms": ("Clinical forms build, preview, publish.", {}),
    "/settings/fields": ("Custom fields.", {}),
    "/settings/vitals": ("Vitals master.", {}),
    "/settings/system-rules": ("System rules edit.", {}),
    "/settings/integrations": ("Integrations ka record (live connection nahi).", {}),
    "/settings/audit-logs": ("Activity log filter aur export.", {}),
}

LIMITATIONS = [
    "Data is computer ke MongoDB (database: nuvertos) me save hota hai. Internet par chalane ke liye hosting aur online database chahiye.",
    "Database ka regular backup lein. Pehli baar sample patients aur records pehle se dikhte hain.",
    "Video call Jitsi Meet par nayi tab me khulti hai; doctor ko Jitsi par login karna pad sakta hai.",
    "Automatic SMS/WhatsApp/email, online payment, ABDM, insurance portal aur lab machine connect nahi hain: inke liye API keys ya agreement chahiye.",
    "Role Permission Matrix save hoti hai par access usse control nahi hota; access src/config/navigation.ts se tay hota hai.",
    "Asli patients se pehle: starter password badlein, HTTPS aur backup lagayein.",
]


def read_navigation():
    """[(group title, [(page title, href, roles)])] parsed from navigation.ts."""
    text = (ROOT / "src/config/navigation.ts").read_text(encoding="utf-8")
    body = text[text.index("export const navigationConfig"):text.index("export function getNavigationForRole")]
    groups = []
    for chunk in re.split(r'\n  \{\s*\n    id: "', body)[1:]:
        title = re.search(r'title: "([^"]+)"', chunk).group(1)
        items = []
        for m in re.finditer(r'\{\s*title: "([^"]+)",\s*href: "([^"]+)",(?:\s*badge: "[^"]*",)?(?:\s*roles: \[([^\]]*)\],)?', chunk):
            items.append((m.group(1), m.group(2), re.findall(r'"([^"]+)"', m.group(3) or "")))
        groups.append((title, items))
    return groups


styles = getSampleStyleSheet()
H1 = ParagraphStyle("h1", parent=styles["Heading1"], fontSize=18, textColor=colors.HexColor("#1d4ed8"), spaceAfter=6)
H2 = ParagraphStyle("h2", parent=styles["Heading2"], fontSize=12.5, textColor=colors.HexColor("#0f172a"), spaceBefore=10, spaceAfter=5)
BODY = ParagraphStyle("body", parent=styles["BodyText"], fontSize=9.5, leading=13)
CELL = ParagraphStyle("cell", parent=BODY, fontSize=8.5, leading=11)
HEAD = ParagraphStyle("head", parent=CELL, textColor=colors.white, fontName="Helvetica-Bold")


def table(rows, widths):
    data = [[Paragraph(c, HEAD) for c in rows[0]]] + [[Paragraph(c, CELL) for c in r] for r in rows[1:]]
    t = Table(data, colWidths=widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1d4ed8")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f1f5f9")]),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    return t


def bullets(items, numbered=False):
    return ListFlowable(
        [ListItem(Paragraph(i, BODY), leftIndent=14) for i in items],
        bulletType="1" if numbered else "bullet", bulletFontSize=9, leftIndent=12,
    )


def footer(canvas, doc):
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748b"))
    canvas.drawString(16 * mm, 10 * mm, "NuvertOS - Role Wise User Guide")
    canvas.drawRightString(A4[0] - 16 * mm, 10 * mm, f"Page {doc.page}")


def build():
    groups = read_navigation()
    every = [href for _, items in groups for _, href, _ in items]
    missing = [h for h in every if h not in PAGES]
    if missing:
        raise SystemExit(f"Add a description for: {missing}")

    story = [
        Paragraph("NuvertOS Hospital Management", H1),
        Paragraph("Role Wise User Guide: har role ka login, daily working aur har page par kya kar sakte hain.", BODY),
        Paragraph("App kaise chalayein", H2),
        bullets([
            "MongoDB service chalu rakhein. Project folder me: <b>npm install</b> (pehli baar), phir <b>npm run dev</b>.",
            "Browser me <b>http://localhost:3000</b> kholein.",
            f"Login page par starter account card click karein. Starter password: <b>{PASSWORD}</b>. Naye users: Settings &gt; Users.",
            "Printer na ho to Print dabane par khulne wale dialog me <b>Save as PDF</b> chunein.",
            "Role badalne ke liye Log Out karke dusre account se login karein. Password: profile menu &gt; Change Password. Search: Ctrl + K.",
        ], numbered=True),
        Paragraph("Login accounts", H2),
        table([["Role", "Email", "Name"]] + [[r, e, n] for r, e, n, _ in ROLES], [38 * mm, 70 * mm, 70 * mm]),
        Paragraph("Patient ka poora safar (roles ke beech)", H2),
        table([
            ["Step", "Kaun", "Kaam"],
            ["1", "Receptionist", "Register Patient, Appointment book, Queue me Check In"],
            ["2", "Nurse", "Vitals record"],
            ["3", "Doctor", "Consultation, Prescription, Lab/Radiology order"],
            ["4", "Lab Technician", "Sample, result, report release"],
            ["5", "Pharmacist", "Prescription dispense / medicine sale"],
            ["6", "Receptionist / Nurse", "Zarurat par IPD admission aur bed"],
            ["7", "Accountant", "Bill, payment, insurance claim"],
            ["8", "Doctor + Nurse + Accountant", "Discharge summary aur clearances"],
            ["9", "Hospital Admin", "Reports aur monitoring"],
        ], [14 * mm, 48 * mm, 116 * mm]),
    ]

    for index, (role, email, name, about) in enumerate(ROLES, 1):
        story += [
            PageBreak(),
            Paragraph(f"{index}. {role}", H1),
            Paragraph(about, BODY),
            Paragraph(f"Login: <b>{email}</b> / <b>{PASSWORD}</b> ({name})", BODY),
            Paragraph("Daily working (step by step)", H2),
            bullets(FLOWS[role], numbered=True),
            Paragraph("Menu ke pages aur unka kaam", H2),
        ]
        for group, items in groups:
            rows = [["Page", "Aap kya kar sakte hain"]]
            for title, href, allowed in items:
                if role != SA and role not in allowed:
                    continue
                common, per_role = PAGES[href]
                rows.append([f"<b>{title}</b><br/>{href}", per_role.get(role, common)])
            if len(rows) > 1:
                story += [Spacer(1, 6), Paragraph(f"<b>{group.replace('&', '&amp;')}</b>", BODY), Spacer(1, 2), table(rows, [62 * mm, 116 * mm])]

    story += [PageBreak(), Paragraph("Limitations (zaroor padhein)", H1), bullets(LIMITATIONS)]

    SimpleDocTemplate(
        str(OUT), pagesize=A4, leftMargin=16 * mm, rightMargin=16 * mm, topMargin=14 * mm, bottomMargin=16 * mm,
        title="NuvertOS Role Wise User Guide",
    ).build(story, onFirstPage=footer, onLaterPages=footer)
    print("Written:", OUT)


if __name__ == "__main__":
    build()
