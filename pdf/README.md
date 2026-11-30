# PDF page, Sheet history and the ERP: run them on your own computer

The PDF page opens a PDF, lets you change its text and numbers right on the page, and saves the same PDF back. Sheet history shows every change made to an `.xlsx`. The ERP is a small accounting program that runs in a browser tab. All three are plain files with no installer, and you can serve them from your own computer.

The live copy is at <https://red1oon.github.io/bim-ootb/pdf/>. Use this page only if you would rather run it yourself.

## Run it on your own computer

1. **Get the files.** Use one of these.
   - On the repository page (<https://github.com/red1oon/bim-ootb>), press **Code**, then **Download ZIP**, and unzip it. The unzipped folder is about 580 MB.
   - Or, if you have Git, copy only the latest version:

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

## Only the PDF page, a smaller download

The PDF page and Sheet history need about 4 MB, not 580 MB. Copy these items out of the download, keeping the same folder names, into one new folder, and start the server in that folder:

- `pdf`
- `modeller/lib/pdfjs`
- `modeller/pdf2dxf`
- `erp/xlsx.mini.min.js`
- `erp/sheet_history.js`
- `erp/sheet_door.js` (only for **Mark for the ERP**; the rest of the page works without it)
- `erp/sheet_addin`

**Organise** (reorder, rotate, delete, insert blank, extract, split to a .zip, add PDF to merge) loads `pdf/lib/pdf-lib/pdf-lib.min.js`, `pdf/organise.js` and `pdf/organise_ui.js` the first time you press it. They are inside the `pdf` folder, so nothing more is copied. Press Organise once while you are online and it then works with the network off.

## The ERP and its demo login

The ERP is in the same download, so it runs from the same server. Its login card asks you to pick, not to type: choose the tenant **GardenWorld**, then the user **GardenAdmin**, then press **Log In**. No password is asked. If you want to drop a workbook on it, choose the organisation **HQ** on the second step first.

To try the drop, open <http://127.0.0.1:8000/erp/sheet_addin/file_it.html>, press **Get a sample invoice**, then drag the downloaded `.xlsx` onto the ERP screen. A draft invoice appears; nothing is completed or posted until you press Complete.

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

## Privacy

Nothing is uploaded. The server only hands files to your own browser, on your own computer, and the address `127.0.0.1` cannot be reached from other computers. A PDF or workbook you open is read inside the browser and stays on the device. The ERP keeps its changes in your browser on this computer; clearing the site data for `127.0.0.1` removes them.

## Licence

MIT, as in the `LICENSE` file of the repository: Copyright (c) 2026 Redhuan D. Oon. The PDF page uses pdf.js (see `modeller/lib/pdfjs/LICENSE`) and SheetJS, loaded as separate files that are not modified.
