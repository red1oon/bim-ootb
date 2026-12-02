# PDF page, Sheet history and the ERP: run them on your own computer

## What this is

The PDF page opens a PDF, lets you change its text and numbers right on the page, and saves the same PDF back. Sheet history shows every change made to an `.xlsx`. The ERP is a small accounting program, a browser twin of iDempiere, that runs in a browser tab. All three are plain files with no installer, and nothing you open is uploaded: a PDF or workbook is read inside your browser and stays on your device.

The live copy is at <https://red1oon.github.io/bim-ootb/pdf/>. Use this page if you would rather run it yourself, or without any internet.

## What you need

- **A current web browser:** Chrome, Edge, Firefox or Safari. Nothing else to install for the PDF page itself.
- **A spreadsheet program, to open the `.xlsx` the PDF page gives you:** Microsoft Excel, LibreOffice **Calc** (not Writer alone) or WPS Spreadsheets.
- **For a run with no internet at all:** Python 3 (or Node.js) to start a small web server, and the download described below.
- **For a password-locked PDF, its password.**

## Use it with no internet

### After one visit online

Open the PDF page once while you are online. It keeps a copy of itself in your browser, and from then on it opens with the network switched off. The README button on the page keeps its own copy of this text the same way. Sheet history and the ERP are not covered by this: for them, use the download below.

### Fully offline, from a download

This works with no internet at all, even on a computer that is cut off from the network. Do the steps once with a network, or carry the files over on a drive.

1. **Get the files.** Use one of these.
   - On the repository page (<https://github.com/red1oon/bim-ootb>), press **Code**, then **Download ZIP**, and unzip it. The unzipped folder is about 580 MB.
   - Or, if you have Git, copy just the latest version:

     ```
     git clone --depth 1 https://github.com/red1oon/bim-ootb.git
     ```

2. **Open a terminal in that folder.** On Windows, open the folder in File Explorer, type `cmd` in the address bar and press Enter. On macOS, right-click the folder and choose "New Terminal at Folder". On Linux, open a terminal and `cd` to the folder.

3. **Start a small web server.** You need Python 3 (free from <https://www.python.org/downloads/>; most Linux and macOS computers already have it). Run the line for your system:

   ```
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

   On Windows, use `py` in place of `python3`:

   ```
   py -m http.server 8000 --bind 127.0.0.1
   ```

   If you have Node.js instead, this does the same:

   ```
   npx serve -l tcp://127.0.0.1:8000 .
   ```

4. **Open the page in your browser.**
   - PDF page: <http://127.0.0.1:8000/pdf/> (press **Try a sample report** to see it work, or **Try a sample invoice** and then **Mark for the ERP** to say which text is the partner, the date and the lines)
   - Sheet history: <http://127.0.0.1:8000/erp/sheet_addin/history.html> (press **Try a sample workbook**)
   - ERP: <http://127.0.0.1:8000/erp/idempiere.html>

Do not open the `.html` files by double-clicking them. A browser blocks a page opened that way from reading the files beside it, so nothing would load. The small web server in step 3 is what makes it work.

## Just the PDF page, a smaller download

The PDF page and Sheet history need about 5 MB, not 580 MB. Copy these items out of the download, keeping the same folder names, into one new folder, and start the server in that folder:

- `pdf`
- `modeller/lib/pdfjs`
- `modeller/pdf2dxf`
- `erp/xlsx.mini.min.js`
- `erp/sheet_history.js`
- `erp/sheet_door.js` (needed for **Mark for the ERP**; the rest of the page works without it)
- `erp/sheet_addin`

**Organise** (reorder, rotate, delete, insert blank, extract, split to a .zip, add PDF to merge) loads `pdf/lib/pdf-lib/pdf-lib.min.js`, `pdf/organise.js` and `pdf/organise_ui.js` when you press it. They are inside the `pdf` folder, so nothing more is copied. Press Organise once while you are online and it then works with the network off.

## The ERP and its demo login

The ERP is in the same download, so it runs from the same server. Its login card asks you to pick, not to type: choose the tenant **GardenWorld**, then the user **GardenAdmin**, then press **Log In**. No password is asked. If you want to drop a workbook on it, choose the organisation **HQ** on the second step of the login.

To try the drop, open <http://127.0.0.1:8000/pdf/>, press **Try a sample invoice**, press **Mark for the ERP** and mark the invoice, press **Download PDF**, then drag the downloaded file onto the ERP screen. A draft invoice appears; nothing is completed or posted until you press Complete.

A PDF works the same way. On the PDF page press **Try a sample invoice**, press **Mark for the ERP**, say which text is the partner, the date and the lines, press **Download PDF**, and drag the saved PDF onto the ERP screen. The ERP reads the page again, checks that the file was not changed behind the PDF page's back, and drafts the invoice with the PDF attached. To read a PDF the ERP uses the same files as the PDF page (the folders `pdf` and `modeller/lib/pdfjs`), so keep them beside `erp` in the folder you serve; they are in the full download. The short list above does not include the ERP.

## What works with no internet

Once the files are on your computer, the PDF page, Sheet history and the ERP all run with the network switched off.

## What does not work from a plain download

- **Opening the files directly.** See the note under the steps above.
- **The 3D viewer and the modeller.** They are not covered here. Their large building files are kept out of the download, so those pages cannot show a building from it.

## Stop it

Go back to the terminal window and press Ctrl+C. Close the browser tab. Nothing else is running.

## Update it

Download the ZIP again, or in the folder you cloned run `git pull`. The PDF page always takes the newest files when you are online.

## Important links

- **Guides:** [how to use the PDF page and Sheet history](https://red1oon.github.io/BIMCompiler/PdfPageGuide/) · [the ERP user guide](https://red1oon.github.io/BIMCompiler/ERPUserGuide/) · [fully offline and air-gapped install of the whole app](https://red1oon.github.io/BIMCompiler/OFFLINE_INSTALL_GUIDE/)
- **The live pages:** [PDF page](https://red1oon.github.io/bim-ootb/pdf/) · [Sheet history](https://red1oon.github.io/bim-ootb/history/) · [the ERP](https://red1oon.github.io/bim-ootb/erp/idempiere.html)
- **The source code of these pages:** <https://github.com/red1oon/bim-ootb>
- **iDempiere itself.** The ERP here follows iDempiere's windows and rules in a browser tab; it is not the iDempiere server. To run the real server: the official site <https://www.idempiere.org/>, its installation documentation <https://docs.idempiere.org/docs/basic-installation>, its source code <https://github.com/idempiere/idempiere>, and its live test sites, which need no install: <https://www.idempiere.org/test-sites/>.

## Prior art and credentials

Each line below comes from a file in this download or from a page that answers. A line whose source cannot be found is not shown.

### Libraries, loaded as separate files and not modified

- **pdf.js** 3.11.174: Apache-2.0, per its licence file `modeller/lib/pdfjs/LICENSE`. Reads and draws the PDF. [Project page](https://mozilla.github.io/pdf.js/).
- **pdf-lib** 1.17.1: MIT, per its licence file `pdf/lib/pdf-lib/LICENSE.md`. Reorders, rotates and merges pages in Organise. [Project page](https://pdf-lib.js.org/).
- **PDFKit** 0.15.2: MIT, per its licence file `common/pdfwriter/pdfkit.LICENSE`. Draws the ERP's report pages. [Project page](https://pdfkit.org/).
- **Liberation Sans, Noto Sans Thai and Noto Sans Lao** fonts: SIL OFL 1.1, per the note `common/pdfwriter/README.md`.
- **jsQR** 1.4.0: Apache-2.0, per its licence file `pdf/lib/jsqr/LICENSE`. Reads a QR code printed on a page, on your device, when a page may hold one; where the browser has a code reader of its own, that one is used. [Project page](https://github.com/cozmo/jsQR).
- **SheetJS** 0.18.5, the file `erp/xlsx.mini.min.js`: no licence file ships with it in this download, so no licence is stated here. [Project page](https://sheetjs.com/).

### The yardstick

The public tool list of iLovePDF is the list we measure the PDF page against: <https://www.ilovepdf.com/>. Nothing of its code or its text is copied. KillerPDF, a free Windows program, was looked at before the work began, from its public feature list; none of its source was read.

### Standards

- **ISO 32000-2** (PDF 2.0), the PDF standard, from the PDF Association's free edition.
- **EN 16931, Factur-X and ZUGFeRD**, the e-invoice standards for a PDF that carries its own invoice data: [EN 16931 on the European Commission's site](https://ec.europa.eu/digital-building-blocks/sites/spaces/DIGITAL/pages/467108974/Registry+of+supporting+artefacts+to+implement+EN16931), [Factur-X](https://fnfe-mpe.org/factur-x/), [ZUGFeRD (FeRD)](https://www.ferd-net.de/). The reader for that data is `pdf/invoice_xml.js`.

- **The QR codes printed on invoices**, each read as its publisher describes it: the MyInvois validation link (Malaysia, LHDN's MyInvois SDK), the ZATCA e-invoice code (Saudi Arabia, [ZATCA's Electronic Invoice Security Features Implementation Standards](https://zatca.gov.sa/ar/E-Invoicing/SystemsDevelopers/Documents/20230519_ZATCA_Electronic_Invoice_Security_Features_Implementation_Standards_vF.pdf)), the Swiss QR-bill ([SIX Implementation Guidelines v2.4](https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/ig-qr-bill-v2.4-en.pdf)) and the EPC payment code (the European Payments Council's guideline EPC069-12). Any other QR code is read as its own publisher describes it: a payment code from PayNet's DuitNow QR Merchant-Presented Mode V1.5 (the EMVCo family), a web address by the WHATWG URL Standard, e-mail / phone / text message / map point by RFC 6068 / 3966 / 5724 / 5870, a contact card by RFC 6350, a Wi-Fi code by ZXing's "Barcode Contents" page. The list of formats is `pdf/code_formats.js`.

### Public test invoices

91 invoice PDFs that we did not make, used just to measure the reader and kept out of this repository: invoice2data (MIT, 13 files), akretion/factur-x (BSD-3, 1 file) and ZUGFeRD/mustangproject (Apache-2.0, 77 files, the FeRD sample invoices). The list, with each file's checksum and licence, is `pdf/tests/corpus_public_manifest.json`. Sources: [invoice2data](https://github.com/invoice-x/invoice2data), [factur-x](https://github.com/akretion/factur-x), [mustangproject](https://github.com/ZUGFeRD/mustangproject).

### What others already do

We claim no novelty. Turning a dropped document into a draft, and reading e-invoice data out of a PDF, are done today (a short search on 2026-11-28, not a full one): [Odoo reads a vendor bill dropped on its purchase journal](https://www.odoo.com/documentation/18.0/applications/finance/accounting/vendor_bills/invoice_digitization.html); [Dynamics 365 Business Central turns incoming PDFs into purchase invoices](https://learn.microsoft.com/en-us/dynamics365/business-central/across-income-documents); [Odoo Community Association add-ons read Factur-X and ZUGFeRD data into a draft bill](https://github.com/OCA/edi/tree/16.0/account_invoice_import); [zonal OCR vendors teach a layout by pointing at fields](https://www.abbyy.com/glossary/what-is-zonal-ocr/).

### Earlier work, dated

The Spatial Compilation paper by the same author carries the priority date 2026-03-30: <https://red1oon.github.io/BIMCompiler/SpatialCompilationPaper/>.

### No AI inside

The user guide says: "There is no AI and no LLM in this app." <https://red1oon.github.io/BIMCompiler/USER_GUIDE/>

## What is still concept, not tested in real use

- **A bubble on any QR code.** Rest the pointer on a code (or tap it) and a bubble says what it holds before anything opens: a web address in full with plain facts (http, a bare IP number, a user name before "@", look-alike letters), a payment code's payee and check digits, a Wi-Fi network with its password hidden until asked. It states facts, not a verdict on a site, and it does not check who owns a bank account. A long file is searched page by page ("page 12 of 70") and each code works as soon as it is found. Tested on made pages and public sample documents, not on real lures.
- **QR codes on an invoice page.** The page reads a MyInvois, ZATCA, Swiss QR-bill or EPC code on your device, checks it against the printed page, and the ERP checks it against the draft. It is a concept: it was never tried on a real MyInvois or ZATCA invoice, it does not check whether a MyInvois invoice is still valid or was cancelled (it gives you the portal's link for that), and India's GST code is not read.
- **Marks over several pages** can be made (a page selector in the marking panel; "This page continues the table" finds a later page's columns by where they sit) and the ERP reads every page they name, but the marks over several pages travel in the PDF only (the .xlsx carries none), and an invoice whose quantity is printed with a unit ("20 Stk") is not yet read: of 90 public invoices none reaches "Ready" beyond the 2 it reached before.
- **Pre-filling the marks on real invoices.** It is proved on the sample invoice this page makes, not on real ones.
- **A real drag of a file from your file manager** onto the ERP.
- **Excel and WPS opening the saved `.xlsx`.** LibreOffice Calc 24.2 was checked; Excel and WPS were not.
- **Marking on a phone**, and **dropping a PDF on the ERP with the network off** (the ERP's PDF reader is not in its offline copy).
- **A PDF that is password-locked** is shown but not changed.
- **Invoices, not other documents.** The page cannot tell a quantity from a price, so it asks you for those marks; with no currency marked, the default price list's currency is used without a word.

## Privacy

Nothing is uploaded. The server just hands files to your own browser, on your own computer, and the address `127.0.0.1` cannot be reached from other computers. A PDF or workbook you open is read inside the browser and stays on the device. The ERP keeps its changes in your browser on this computer; clearing the site data for `127.0.0.1` removes them.

## Licence

MIT, as in the `LICENSE` file of the repository: Copyright (c) 2026 Redhuan D. Oon. Some ERP files carry GPL-2.0-only in their own header lines; the files of the PDF page and Sheet history do not. The libraries and their licences are listed above.
