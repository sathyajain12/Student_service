// Builds the printable HTML for an application. Used by the admin portal's
// "Download PDF" button (printed by the browser) and by the backend, which
// renders the same HTML to a PDF and attaches it to the CoE notification email.
// Keep this file free of imports so both the Vite frontend and the Worker can bundle it.

const escapeHtml = (str) => String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

const IST = 'Asia/Kolkata';

// D1 stores timestamps as "YYYY-MM-DD HH:MM:SS" in UTC with no zone marker.
function parseDbTimestamp(ts) {
    if (!ts) return null;
    const s = String(ts);
    const d = new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s) ? s.replace(' ', 'T') + 'Z' : s);
    return isNaN(d.getTime()) ? null : d;
}

export function buildApplicationPdfHtml(app, details) {
    const fd = details.formData || {};
    const files = details.files || [];
    const responseDocuments = details.responseDocuments || [];
    const stageTimestamps = details.stageTimestamps || {};

    // DD-MM-YYYY in IST, so the server (UTC) and the admin's browser print the same date.
    const fmtDate = (ts) => {
        const d = parseDbTimestamp(ts);
        if (!d) return '';
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: IST, day: '2-digit', month: '2-digit', year: 'numeric' })
            .formatToParts(d).map(x => [x.type, x.value]));
        return `${p.day}-${p.month}-${p.year}`;
    };
    const fmtDateTime = (ts) => {
        const d = parseDbTimestamp(ts);
        return d ? d.toLocaleString('en-IN', { timeZone: IST }) : '';
    };

    // ── SUPPLEMENTARY EXAM: OFFICIAL PRINTED FORM LAYOUT ──────────────────
    if (app.form_type === 'Application for Supplementary Examinations Registration') {
        const currentYear = new Date().getFullYear();
        const fullAddress = [fd.address_line1, fd.address_line2].filter(Boolean).join(', ');
        const submissionDate = fmtDate(app.created_at);
        const codes = (fd.paper_codes || '').split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
        const titles = (fd.paper_titles || '').split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
        const numRows = codes.length || 1;
        const courseRows = Array.from({ length: numRows }, (_, i) =>
            `<tr>
              <td style="text-align:center">${i + 1}.</td>
              <td>${escapeHtml(fd.Semester || '')}</td>
              <td>${escapeHtml(codes[i] || '')}</td>
              <td>${escapeHtml(titles[i] || '')}</td>
            </tr>`
        ).join('');

        const suppHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Supplementary Exam Application – ${escapeHtml(app.id)}</title>
  <style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Times New Roman', Times, serif; font-size: 12px; color: #000; padding: 28px; }
.header { text-align: center; margin-bottom: 8px; display: flex; align-items: center; justify-content: center; gap: 16px; }
.header-text { text-align: center; }
.institute-name { font-size: 15px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; }
.deemed { font-size: 11px; margin-top: 2px; }
.address { font-size: 11px; margin-top: 4px; }
hr { border: none; border-top: 1.5px solid #000; margin: 10px 0 14px 0; }
.form-title { text-align: center; font-weight: bold; font-size: 13px; text-transform: uppercase; margin-bottom: 4px; }
.form-subtitle { text-align: center; font-size: 12px; margin-bottom: 3px; }
.section-label { font-weight: bold; padding: 4px 8px; border: 1px solid #000; border-bottom: none; background: #fff; margin-top: 14px; font-size: 12px; }
table { width: 100%; border-collapse: collapse; }
td, th { border: 1px solid #000; padding: 3px 8px; font-size: 11px; vertical-align: top; }
th { font-weight: bold; text-align: center; background: #fff; }
.num-col { width: 28px; text-align: center; }
.label-col { width: 44%; }
.decl-note { font-size: 10px; font-style: italic; margin-top: 3px; }
.course-note { font-size: 11px; margin: 12px 0 5px 0; }
@media print { body { padding: 15px; } }
  </style>
</head>
<body>
  <div class="header">
<img src="https://sssihl-student-service.pages.dev/logo.png" alt="SSSIHL Logo" style="height:60px;width:auto;" />
<div class="header-text">
  <div class="institute-name">Sri Sathya Sai Institute of Higher Learning</div>
  <div class="deemed">(Deemed to be University)</div>
  <div class="address">Vidyagiri, Prasanthi Nilayam – 515 134, Sri Sathya Sai Dist., A.P.</div>
</div>
  </div>
  <hr>

  <div class="form-title">Application for Supplementary Examinations Registration</div>
  <div class="form-subtitle">JUNE / DECEMBER &nbsp; ${currentYear}</div>
  <div class="form-subtitle">(Application is forwarded through Director of Campus)</div>

  <div class="section-label">Applicant Information:</div>
  <table>
<tbody>
  <tr>
    <td class="num-col">1</td>
    <td class="label-col">Name of Candidate<br><span style="font-size:10px;font-style:italic">(as printed on the Original Grade Card)</span></td>
    <td>${escapeHtml(app.applicant_name || '')}</td>
  </tr>
  <tr>
    <td class="num-col">2</td>
    <td class="label-col">Full Address</td>
    <td>${escapeHtml(fullAddress)}</td>
  </tr>
  <tr>
    <td class="num-col">3</td>
    <td class="label-col">City</td>
    <td>${escapeHtml(fd.city || '')}</td>
  </tr>
  <tr>
    <td class="num-col">4</td>
    <td class="label-col">State / Province</td>
    <td>${escapeHtml(fd.state_province || '')}</td>
  </tr>
  <tr>
    <td class="num-col">5</td>
    <td class="label-col">Country</td>
    <td>${escapeHtml(fd.country || '')}</td>
  </tr>
  <tr>
    <td class="num-col">6</td>
    <td class="label-col">Postal Code</td>
    <td>${escapeHtml(fd.postal_code || '')}</td>
  </tr>
  <tr>
    <td class="num-col">7</td>
    <td class="label-col">Mobile Number</td>
    <td>${escapeHtml(fd.Mobile_Number || '')}</td>
  </tr>
  <tr>
    <td class="num-col">8</td>
    <td class="label-col">E-mail ID</td>
    <td>${escapeHtml(app.student_email || '')}</td>
  </tr>
  <tr>
    <td class="num-col">9</td>
    <td class="label-col">Declaration</td>
    <td>
      ${escapeHtml(fd.declaration || '')}
      <div class="decl-note">(If on medical Grounds, find it difficult to take the examination, I will duly inform the Director of the Campus and the Controller of Examinations in advance, so that my candidature for the next examination may not stand forfeited.)</div>
    </td>
  </tr>
  <tr>
    <td class="num-col">10</td>
    <td class="label-col">Date of Submission</td>
    <td>${escapeHtml(submissionDate)}</td>
  </tr>
</tbody>
  </table>

  <div class="section-label">Official Information:</div>
  <table>
<tbody>
  <tr>
    <td class="num-col">1</td>
    <td class="label-col">Campus</td>
    <td>${escapeHtml(app.campus || '')}</td>
  </tr>
  <tr>
    <td class="num-col">2</td>
    <td class="label-col">Registered Number</td>
    <td>${escapeHtml(app.reg_no || '')}</td>
  </tr>
  <tr>
    <td class="num-col">3</td>
    <td class="label-col">Programme</td>
    <td>${escapeHtml(fd.Programme || '')}</td>
  </tr>
  <tr>
    <td class="num-col">4</td>
    <td class="label-col">Period of Study</td>
    <td>${escapeHtml(fd.Period_of_Study || '')}</td>
  </tr>
  <tr>
    <td class="num-col">5</td>
    <td class="label-col">Campus forwarded to Director</td>
    <td>${escapeHtml(fmtDate(stageTimestamps.campusForwardedAt))}</td>
  </tr>
  <tr>
    <td class="num-col">6</td>
    <td class="label-col">Director Approved on</td>
    <td>${escapeHtml(fmtDate(stageTimestamps.directorApprovedAt))}</td>
  </tr>
</tbody>
  </table>

  <p class="course-note">Details of Course(s) in which the candidate intends appearing for the Supplementary Examinations.</p>
  <table>
<thead>
  <tr>
    <th style="width:50px;">S. No.</th>
    <th style="width:110px;">Semester Number</th>
    <th style="width:110px;">Course Code</th>
    <th>Title of the Course</th>
  </tr>
</thead>
<tbody>${courseRows}</tbody>
  </table>
</body>
</html>`;

        return suppHtml;
    }

    // ── CGPA TO PERCENTAGE CONVERSION: OFFICIAL PRINTED FORM LAYOUT ──────
    if (app.form_type === 'Application for CGPA to Percentage Conversion') {
        const fullAddress = [fd.address_line1, fd.address_line2].filter(Boolean).join(', ');
        const submissionDate = fmtDate(app.created_at);

        const cgpaHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>CGPA to Percentage Conversion – ${escapeHtml(app.id)}</title>
  <style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Times New Roman', Times, serif; font-size: 12px; color: #000; padding: 28px; }
.header { text-align: center; margin-bottom: 8px; display: flex; align-items: center; justify-content: center; gap: 16px; }
.header-text { text-align: center; }
.institute-name { font-size: 15px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; }
.deemed { font-size: 11px; margin-top: 2px; }
.address { font-size: 11px; margin-top: 4px; }
hr { border: none; border-top: 1.5px solid #000; margin: 10px 0 14px 0; }
.form-title { text-align: center; font-weight: bold; font-size: 13px; text-transform: uppercase; margin-bottom: 14px; }
.section-label { font-weight: bold; padding: 4px 8px; border: 1px solid #000; border-bottom: none; background: #fff; margin-top: 14px; font-size: 12px; }
table { width: 100%; border-collapse: collapse; }
td { border: 1px solid #000; padding: 5px 8px; font-size: 11px; vertical-align: top; }
.num-col { width: 28px; text-align: center; }
.label-col { width: 44%; }
@media print { body { padding: 15px; } }
  </style>
</head>
<body>
  <div class="header">
<img src="https://sssihl-student-service.pages.dev/logo.png" alt="SSSIHL Logo" style="height:60px;width:auto;" />
<div class="header-text">
  <div class="institute-name">Sri Sathya Sai Institute of Higher Learning</div>
  <div class="deemed">(Deemed to be University)</div>
  <div class="address">Vidyagiri, Prasanthi Nilayam – 515 134, Sri Sathya Sai Dist., A.P.</div>
</div>
  </div>
  <hr>
  <div class="form-title">Application for CGPA to Percentage Conversion</div>

  <div class="section-label">Applicant Information:</div>
  <table>
<tbody>
  <tr>
    <td class="num-col">1</td>
    <td class="label-col">Name of Candidate<br><span style="font-size:10px;font-style:italic">(as printed on the Original Grade Card)</span></td>
    <td>${escapeHtml(app.applicant_name || '')}</td>
  </tr>
  <tr>
    <td class="num-col">2</td>
    <td class="label-col">Full Address</td>
    <td>${escapeHtml(fullAddress)}</td>
  </tr>
  <tr>
    <td class="num-col">3</td>
    <td class="label-col">City</td>
    <td>${escapeHtml(fd.city || '')}</td>
  </tr>
  <tr>
    <td class="num-col">4</td>
    <td class="label-col">State / Province</td>
    <td>${escapeHtml(fd.state_province || '')}</td>
  </tr>
  <tr>
    <td class="num-col">5</td>
    <td class="label-col">Country</td>
    <td>${escapeHtml(fd.country || '')}</td>
  </tr>
  <tr>
    <td class="num-col">6</td>
    <td class="label-col">Postal Code</td>
    <td>${escapeHtml(fd.postal_code || '')}</td>
  </tr>
  <tr>
    <td class="num-col">7</td>
    <td class="label-col">Mobile Number</td>
    <td>${escapeHtml(fd.Mobile_Number || '')}</td>
  </tr>
  <tr>
    <td class="num-col">8</td>
    <td class="label-col">E-mail Address</td>
    <td>${escapeHtml(app.student_email || '')}</td>
  </tr>
  <tr>
    <td class="num-col">9</td>
    <td class="label-col">Date of Submission</td>
    <td>${escapeHtml(submissionDate)}</td>
  </tr>
</tbody>
  </table>

  <div class="section-label">Official Information:</div>
  <table>
<tbody>
  <tr>
    <td class="num-col">1</td>
    <td class="label-col">Campus</td>
    <td>${escapeHtml(app.campus || '')}</td>
  </tr>
  <tr>
    <td class="num-col">2</td>
    <td class="label-col">Registered Number</td>
    <td>${escapeHtml(fd.Registration_Number || app.reg_no || '')}</td>
  </tr>
  <tr>
    <td class="num-col">3</td>
    <td class="label-col">Programme</td>
    <td>${escapeHtml(fd.Programme || app.programme || '')}</td>
  </tr>
  <tr>
    <td class="num-col">4</td>
    <td class="label-col">Period of Study</td>
    <td>${escapeHtml(fd.Period_of_Study || '')}</td>
  </tr>
  <tr>
    <td class="num-col">5</td>
    <td class="label-col">Month and Year of Passing</td>
    <td>${escapeHtml(fd.graduation_year || '')}</td>
  </tr>
  <tr>
    <td class="num-col">6</td>
    <td class="label-col">CGPA</td>
    <td>${escapeHtml(fd.CGPA || '')}</td>
  </tr>
</tbody>
  </table>
</body>
</html>`;

        return cgpaHtml;
    }

    // ── RE-TOTALLING: OFFICIAL PRINTED FORM LAYOUT ────────────────────────
    if (app.form_type === 'Application for Re-Totalling of Marks') {
        const fullAddress = [fd.address_line1, fd.address_line2].filter(Boolean).join(', ');
        const submissionDate = fmtDate(app.created_at);
        const examPeriod = fd.period_of_examination || '';
        const sbiUploaded = files.some(f => f.field_name === 'sbiReceipt') ? 'Yes' : 'No';

        // Parse paperTable JSON for courses
        let courseRows = '';
        try {
            const courses = JSON.parse(fd.paper_codes_titles_for_retotaling || '[]');
            if (Array.isArray(courses) && courses.length > 0) {
                courseRows = courses.map((c, i) => `
                  <tr>
                    <td class="num-col">${6 + i * 3}</td>
                    <td class="label-col">Course Code</td>
                    <td>${escapeHtml(c.paperCode || c.code || c.Code || '')}</td>
                  </tr>
                  <tr>
                    <td class="num-col">${7 + i * 3}</td>
                    <td class="label-col">Title of the Course</td>
                    <td>${escapeHtml(c.paperTitle || c.title || c.Title || '')}</td>
                  </tr>
                  <tr>
                    <td class="num-col">${8 + i * 3}</td>
                    <td class="label-col">Semester</td>
                    <td>${escapeHtml(String(c.semester || c.Semester || ''))}</td>
                  </tr>`).join('');
            } else {
                // Fallback: display raw value
                courseRows = `
                  <tr><td class="num-col">6</td><td class="label-col">Course Details</td><td>${escapeHtml(fd.paper_codes_titles_for_retotaling || '')}</td></tr>`;
            }
        } catch {
            courseRows = `
              <tr><td class="num-col">6</td><td class="label-col">Course Code</td><td>${escapeHtml(fd.paper_codes_titles_for_retotaling || '')}</td></tr>`;
        }

        const retotalHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Re-Totalling Application – ${escapeHtml(app.id)}</title>
  <style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Times New Roman', Times, serif; font-size: 12px; color: #000; padding: 28px; }
.header { text-align: center; margin-bottom: 8px; display: flex; align-items: center; justify-content: center; gap: 16px; }
.header-text { text-align: center; }
.institute-name { font-size: 15px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; }
.deemed { font-size: 11px; margin-top: 2px; }
.address { font-size: 11px; margin-top: 4px; }
hr { border: none; border-top: 1.5px solid #000; margin: 10px 0 14px 0; }
.form-title { text-align: center; font-weight: bold; font-size: 13px; text-transform: uppercase; margin-bottom: 4px; }
.form-subtitle { text-align: center; font-size: 11px; font-style: italic; margin-bottom: 14px; }
.section-label { font-weight: bold; padding: 4px 8px; border: 1px solid #000; border-bottom: none; background: #fff; margin-top: 14px; font-size: 12px; }
table { width: 100%; border-collapse: collapse; }
td { border: 1px solid #000; padding: 3px 8px; font-size: 11px; vertical-align: top; }
.num-col { width: 28px; text-align: center; }
.label-col { width: 30%; }
@media print { body { padding: 15px; } }
  </style>
</head>
<body>
  <div class="header">
<img src="https://sssihl-student-service.pages.dev/logo.png" alt="SSSIHL Logo" style="height:60px;width:auto;" />
<div class="header-text">
  <div class="institute-name">Sri Sathya Sai Institute of Higher Learning</div>
  <div class="deemed">(Deemed to be University)</div>
  <div class="address">Vidyagiri, Prasanthi Nilayam – 515 134, Sri Sathya Sai Dist., A.P.</div>
</div>
  </div>
  <hr>
  <div class="form-title">Application for Re-Totalling${examPeriod ? ' – ' + escapeHtml(examPeriod) : ''}</div>
  <div class="form-subtitle">(Application for re-totalling is submitted by the candidate, directly to the Controller of Examinations)</div>

  <div class="section-label">Applicant Information:</div>
  <table>
<tbody>
  <tr>
    <td class="num-col">1</td>
    <td class="label-col">Name of Candidate</td>
    <td>${escapeHtml(app.applicant_name || '')}</td>
  </tr>
  <tr>
    <td class="num-col">2</td>
    <td class="label-col">Full Postal Address</td>
    <td>${escapeHtml(fullAddress)}</td>
  </tr>
  <tr>
    <td class="num-col">3</td>
    <td class="label-col">City</td>
    <td>${escapeHtml(fd.city || '')}</td>
  </tr>
  <tr>
    <td class="num-col">4</td>
    <td class="label-col">State / Province</td>
    <td>${escapeHtml(fd.state_province || '')}</td>
  </tr>
  <tr>
    <td class="num-col">5</td>
    <td class="label-col">Country</td>
    <td>${escapeHtml(fd.country || '')}</td>
  </tr>
  <tr>
    <td class="num-col">6</td>
    <td class="label-col">Postal Code</td>
    <td>${escapeHtml(fd.postal_code || '')}</td>
  </tr>
  <tr>
    <td class="num-col">7</td>
    <td class="label-col">Mobile Number</td>
    <td>${escapeHtml(fd.Mobile_Number || '')}</td>
  </tr>
  <tr>
    <td class="num-col">8</td>
    <td class="label-col">E-mail ID</td>
    <td>${escapeHtml(app.student_email || '')}</td>
  </tr>
  <tr>
    <td class="num-col">9</td>
    <td class="label-col">ABC / APAAR ID</td>
    <td>${escapeHtml(app.abc_apaar_id || '')}</td>
  </tr>
  <tr>
    <td class="num-col">10</td>
    <td class="label-col">Date of Submission</td>
    <td>${escapeHtml(submissionDate)}</td>
  </tr>
</tbody>
  </table>

  <div class="section-label">Official Information:</div>
  <table>
<tbody>
  <tr>
    <td class="num-col">1</td>
    <td class="label-col">Campus</td>
    <td>${escapeHtml(app.campus || '')}</td>
  </tr>
  <tr>
    <td class="num-col">2</td>
    <td class="label-col">Registered Number</td>
    <td>${escapeHtml(String(app.reg_no || fd.reg_no || ''))}</td>
  </tr>
  <tr>
    <td class="num-col">3</td>
    <td class="label-col">Academic Programme</td>
    <td>${escapeHtml(fd.Programme || app.programme || '')}</td>
  </tr>
  <tr>
    <td class="num-col">4</td>
    <td class="label-col">Examination Type</td>
    <td>${escapeHtml(fd.exam_type || '')}</td>
  </tr>
  <tr>
    <td class="num-col">5</td>
    <td class="label-col">SBI Collect Receipt uploaded</td>
    <td>${sbiUploaded}</td>
  </tr>
  ${courseRows}
</tbody>
  </table>
</body>
</html>`;

        return retotalHtml;
    }
    // ───────────────────────────────────────────────────────────────────────

    // Human-readable labels for each form table's columns
    const FORM_FIELD_LABELS = {
        'Application for Duplicate Grade Card': [
            ['Programme', 'Academic Programme'],
            ['Period_of_Study', 'Period of Study'],
            ['Semester', 'Semester'],
            ['Mobile_Number', 'Mobile Number'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
            ['Reason', 'Reason for Loss'],
        ],
        'Application for CGPA to Percentage Conversion': [
            ['Registration_Number', 'Registration Number'],
            ['Programme', 'Academic Programme'],
            ['Period_of_Study', 'Period of Study'],
            ['graduation_year', 'Month & Year of Passing'],
            ['CGPA', 'CGPA'],
            ['Mobile_Number', 'Mobile Number'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
        ],
        'Application for Supplementary Examinations Registration': [
            ['Programme', 'Academic Programme'],
            ['Period_of_Study', 'Period of Study'],
            ['Semester', 'Semester'],
            ['paper_codes', 'Paper Code(s)'],
            ['paper_titles', 'Paper Title(s)'],
            ['Mobile_Number', 'Mobile Number'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
            ['declaration', 'Declaration'],
        ],
        'Application for Duplicate Degree Certificate': [
            ['Programme', 'Academic Programme'],
            ['Period_of_Study', 'Period of Study'],
            ['year_of_passing', 'Year of Original Degree Issue'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
            ['Reason', 'Reason for Loss'],
        ],
        'Application for Registration of Student Name change in the Institute Records': [
            ['existing_name', 'Current Name'],
            ['Father_name', "Father's Name"],
            ['changed_name', 'Changed Name (as per Gazette)'],
            ['Mobile_Number', 'Mobile Number'],
            ['Period_of_Study', 'Period of Study'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
        ],
        'Application for Repeating Examinations Registration (CIE and ESE)': [
            ['Programme', 'Academic Programme'],
            ['Period_of_Study', 'Period of Study'],
            ['Semester', 'Semester'],
            ['paper_codes', 'Paper Code(s)'],
            ['paper_titles', 'Paper Title(s)'],
            ['Mobile_Number', 'Mobile Number'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
            ['declaration', 'Declaration'],
        ],
        'Application for Re-Totalling of Marks': [
            ['Programme', 'Academic Programme'],
            ['exam_type', 'Examination Type'],
            ['period_of_examination', 'Examination Month & Year'],
            ['paper_codes_titles_for_retotaling', 'Subject Code'],
            ['Mobile_Number', 'Mobile Number'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
        ],
        'Application for On-Request Degree Certificate': [
            ['Degree_applied_for', 'Degree Applied For'],
            ['Mobile_Number', 'Mobile Number'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
        ],
        'SSSIHL - XLV Annual Convocation November 2026 - Registration Form': [
            ['category', 'Category'],
            ['programme', 'Programme'],
            ['registration_number', 'Registered Number'],
            ['attendance_type', 'Attendance Type'],
            ['date_of_birth', 'Date of Birth'],
            ['postal_address', 'Postal Address'],
            ['active_mobile', 'Active Mobile Number'],
            ['alternate_mobile', 'Alternate Mobile Number'],
            ['prev_board_university', 'Previous Board / University'],
            ['prev_qualification_programme', 'Previous Qualification Programme'],
            ['prev_qualification_certificate_no', 'Certificate No.'],
            ['declaration', 'Declaration'],
        ],
        'Application for Migration Certificate': [
            ['Registration_Number', 'Registration Number'],
            ['programme', 'Academic Programme'],
            ['date_of_birth', 'Date of Birth'],
            ['admission_year', 'Year of Admission'],
            ['Campus_of_admission', 'Campus of Admission'],
            ['last_examination_passed', 'Last Examination Details'],
            ['degree_recieved', 'Degree Certificate Received'],
            ['university_to_migrate', 'University/Institute to Join'],
            ['delivery_preference', 'Delivery Preference'],
            ['Mobile_Number', 'Mobile Number'],
            ['address_line1', 'Address Line 1'],
            ['address_line2', 'Address Line 2'],
            ['country', 'Country'],
            ['state_province', 'State/Province/Region'],
            ['city', 'City'],
            ['postal_code', 'Postal Code'],
            ['correspondence_address', 'Correspondence Address'],
        ],
    };

    const statusColors = { APPROVED: '#10b981', COMPLETED: '#059669', DISPATCHED: '#0ea5e9', REJECTED: '#ef4444', PENDING: '#f59e0b' };
    const statusColor = statusColors[app.status] || '#64748b';

    const DATE_FIELDS = new Set(['date_of_birth', 'admission_year', 'graduation_year', 'year_of_passing']);
    const formatDateValue = (key, value) => {
        if (!DATE_FIELDS.has(key)) return value;
        const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
        return match ? `${match[3]}-${match[2]}-${match[1]}` : value;
    };

    const fieldDefs = FORM_FIELD_LABELS[app.form_type] || [];
    const formFieldRows = fieldDefs
        .filter(([key]) => fd[key] !== null && fd[key] !== undefined && fd[key] !== '')
        .map(([key, label]) => `<tr><td style="font-weight:600;width:40%">${escapeHtml(label)}</td><td>${escapeHtml(formatDateValue(key, fd[key]))}</td></tr>`)
        .join('');

    const fileListRows = files.map(f =>
        `<tr><td>${escapeHtml(f.file_name)}</td><td>${escapeHtml(f.file_type)}</td><td>${(f.file_size / 1024).toFixed(1)} KB</td></tr>`
    ).join('');

    const responseListRows = responseDocuments.map(f =>
        `<tr><td>${escapeHtml(f.file_name)}</td><td>${escapeHtml(f.file_type)}</td><td>${(f.file_size / 1024).toFixed(1)} KB</td><td>${escapeHtml(f.uploaded_by || 'Admin')}</td></tr>`
    ).join('');

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Application – ${escapeHtml(app.id)}</title>
  <style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Arial, sans-serif; font-size: 13px; color: #0f172a; padding: 32px; }
.header { border-bottom: 3px solid #1e3a5f; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
.institute { font-size: 18px; font-weight: bold; color: #1e3a5f; }
.sub-institute { font-size: 12px; color: #64748b; margin-top: 2px; }
.app-id { font-size: 11px; font-family: monospace; color: #64748b; text-align: right; }
.form-title { font-size: 15px; font-weight: bold; color: #1e3a5f; text-align: right; max-width: 280px; }
.status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: bold; color: white; background: ${statusColor}; margin-top: 6px; }
.section { margin-bottom: 22px; }
.section-title { font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; color: #2563eb; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 12px; }
.info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.info-item label { font-size: 11px; color: #64748b; display: block; margin-bottom: 2px; }
.info-item span { font-size: 13px; font-weight: 600; color: #0f172a; }
table { width: 100%; border-collapse: collapse; font-size: 12px; }
th { background: #f1f5f9; padding: 8px 10px; text-align: left; font-weight: 700; color: #475569; border: 1px solid #e2e8f0; }
td { padding: 7px 10px; border: 1px solid #e2e8f0; color: #0f172a; vertical-align: top; }
tr:nth-child(even) td { background: #f8fafc; }
.footer { border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 32px; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
@media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
<div style="display:flex;align-items:center;gap:14px;">
  <img src="https://sssihl-student-service.pages.dev/logo.png" alt="SSSIHL Logo" style="height:64px;width:auto;" />
  <div>
    <div class="institute">Sri Sathya Sai Institute of Higher Learning</div>
    <div class="sub-institute">Office of the Controller of Examinations</div>
  </div>
</div>
<div style="text-align:right">
  <div class="form-title">${escapeHtml(app.form_type)}</div>
  <div class="app-id">App ID: ${escapeHtml(app.id)}</div>
  <span class="status-badge">${escapeHtml(app.status)}</span>
</div>
  </div>

  <div class="section">
<div class="section-title">Applicant Information</div>
<div class="info-grid">
  <div class="info-item"><label>Full Name</label><span>${escapeHtml(app.applicant_name || 'N/A')}</span></div>
  <div class="info-item"><label>Registration Number</label><span>${escapeHtml(app.reg_no || 'N/A')}</span></div>
  <div class="info-item"><label>Campus</label><span>${escapeHtml(app.campus || 'N/A')}</span></div>
  <div class="info-item"><label>Email Address</label><span>${escapeHtml(app.student_email || 'N/A')}</span></div>
  ${app.abc_apaar_id ? `<div class="info-item"><label>ABC / APAAR ID</label><span>${escapeHtml(app.abc_apaar_id)}</span></div>` : ''}
  <div class="info-item"><label>Date of Submission</label><span>${fmtDateTime(app.created_at)}</span></div>
</div>
  </div>

  ${formFieldRows ? `
  <div class="section">
<div class="section-title">Form Details</div>
<table>
  <tbody>${formFieldRows}</tbody>
</table>
  </div>` : ''}

  ${files.length > 0 ? `
  <div class="section">
<div class="section-title">Student Submitted Documents</div>
<table>
  <thead><tr><th>File Name</th><th>Type</th><th>Size</th></tr></thead>
  <tbody>${fileListRows}</tbody>
</table>
  </div>` : ''}

  ${responseDocuments.length > 0 ? `
  <div class="section">
<div class="section-title">Response Documents (Uploaded by Admin)</div>
<table>
  <thead><tr><th>File Name</th><th>Type</th><th>Size</th><th>Uploaded By</th></tr></thead>
  <tbody>${responseListRows}</tbody>
</table>
  </div>` : ''}

  ${app.director_comment ? `
  <div class="section">
<div class="section-title">Director's Comments</div>
<div style="padding:10px 12px;background:#faf5ff;border:1px solid #e9d5ff;border-radius:6px;font-size:13px;color:#4c1d95;">${escapeHtml(app.director_comment)}</div>
  </div>` : ''}

  <div class="footer">
<span>Generated on ${new Date().toLocaleString('en-IN', { timeZone: IST })}</span>
<span>SSSIHL — Student Services Portal</span>
  </div>
</body>
</html>`;

    return html;
}
