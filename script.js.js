const defaultResultsData = [
  {
    studentId: "UGR/1234/15",
    name: "Hanna Bekele",
    semester: "1",
    courses: [
      { course: "Mathematics I", grade: "A", point: 4.0 },
      { course: "Communicative English", grade: "B+", point: 3.5 },
      { course: "Introduction to Economics", grade: "A-", point: 3.7 },
      { course: "Computer Skills", grade: "A", point: 4.0 }
    ]
  },
  {
    studentId: "UGR/5678/15",
    name: "Abel Tadesse",
    semester: "2",
    courses: [
      { course: "Data Science Basics", grade: "B", point: 3.0 },
      { course: "Global Trends", grade: "B+", point: 3.5 },
      { course: "Geopolitics", grade: "A-", point: 3.7 },
      { course: "Social Anthropology", grade: "B", point: 3.0 }
    ]
  }
];

const STORAGE_KEY = "university_results_data";
const ADMIN_SESSION_KEY = "university_admin_logged_in";
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin123";
const resultsData = loadResults();

const form = document.getElementById("resultForm");
const output = document.getElementById("resultOutput");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminForm = document.getElementById("adminForm");
const uploadForm = document.getElementById("uploadForm");
const adminProtected = document.getElementById("adminProtected");
const logoutButton = document.getElementById("logoutButton");
const loginMessage = document.getElementById("loginMessage");
const adminMessage = document.getElementById("adminMessage");
const uploadMessage = document.getElementById("uploadMessage");

function loadResults() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return [...defaultResultsData];
  }

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [...defaultResultsData];
  } catch (error) {
    return [...defaultResultsData];
  }
}

function saveResults() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(resultsData));
}

function isAdminLoggedIn() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
}

function setAdminLoggedIn(value) {
  sessionStorage.setItem(ADMIN_SESSION_KEY, value ? "true" : "false");
}

function updateAdminVisibility() {
  const loggedIn = isAdminLoggedIn();
  adminLoginForm.classList.toggle("hidden", loggedIn);
  adminProtected.classList.toggle("hidden", !loggedIn);
  loginMessage.textContent = loggedIn ? "Admin logged in." : "Login required for admin actions.";
}

function calculateGpa(courses) {
  const total = courses.reduce((sum, course) => sum + course.point, 0);
  return (total / courses.length).toFixed(2);
}

function renderResult(student) {
  const rows = student.courses
    .map(
      (c) =>
        `<tr><td>${c.course}</td><td>${c.grade}</td><td>${c.point.toFixed(1)}</td></tr>`
    )
    .join("");

  output.innerHTML = `
    <p><strong>Name:</strong> ${student.name}</p>
    <p><strong>Student ID:</strong> ${student.studentId}</p>
    <p><strong>Semester:</strong> ${student.semester}</p>
    <table class="result-list">
      <thead>
        <tr>
          <th>Course</th>
          <th>Grade</th>
          <th>Point</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p><strong>GPA:</strong> ${calculateGpa(student.courses)}</p>
  `;
}

function upsertCourseResult(studentId, name, semester, course, grade, point) {
  const normalizedId = studentId.trim().toUpperCase();
  const normalizedName = name.trim();
  const normalizedSemester = String(semester).trim();
  const normalizedCourse = course.trim();
  const normalizedGrade = grade.trim().toUpperCase();
  const numericPoint = Number(point);

  if (!normalizedId || !normalizedName || !normalizedSemester || !normalizedCourse || !normalizedGrade) {
    return { ok: false, message: "Missing required fields." };
  }

  if (!Number.isFinite(numericPoint) || numericPoint < 0 || numericPoint > 4) {
    return { ok: false, message: "Point must be between 0 and 4." };
  }

  let student = resultsData.find(
    (entry) => entry.studentId.toUpperCase() === normalizedId && entry.semester === normalizedSemester
  );

  if (!student) {
    student = {
      studentId: normalizedId,
      name: normalizedName,
      semester: normalizedSemester,
      courses: []
    };
    resultsData.push(student);
  }

  student.name = normalizedName;

  const existingCourse = student.courses.find(
    (item) => item.course.toLowerCase() === normalizedCourse.toLowerCase()
  );

  if (existingCourse) {
    existingCourse.grade = normalizedGrade;
    existingCourse.point = numericPoint;
  } else {
    student.courses.push({
      course: normalizedCourse,
      grade: normalizedGrade,
      point: numericPoint
    });
  }

  saveResults();
  return { ok: true, message: "Result saved successfully." };
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const studentId = document.getElementById("studentId").value.trim().toUpperCase();
  const semester = document.getElementById("semester").value;

  const match = resultsData.find(
    (entry) => entry.studentId.toUpperCase() === studentId && entry.semester === semester
  );

  if (!match) {
    output.innerHTML = "<p>Result not found. Please check Student ID and semester.</p>";
    return;
  }

  renderResult(match);
});

adminLoginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const username = document.getElementById("adminUsername").value.trim();
  const password = document.getElementById("adminPassword").value;

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    setAdminLoggedIn(true);
    adminLoginForm.reset();
    updateAdminVisibility();
    return;
  }

  loginMessage.textContent = "Invalid username or password.";
});

logoutButton.addEventListener("click", () => {
  setAdminLoggedIn(false);
  updateAdminVisibility();
});

adminForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!isAdminLoggedIn()) {
    adminMessage.textContent = "Unauthorized. Please login as admin.";
    return;
  }

  const studentId = document.getElementById("adminStudentId").value;
  const name = document.getElementById("adminName").value;
  const semester = document.getElementById("adminSemester").value;
  const course = document.getElementById("adminCourse").value;
  const grade = document.getElementById("adminGrade").value;
  const point = document.getElementById("adminPoint").value;

  const result = upsertCourseResult(studentId, name, semester, course, grade, point);
  adminMessage.textContent = result.message;

  if (result.ok) {
    adminForm.reset();
  }
});

uploadForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!isAdminLoggedIn()) {
    uploadMessage.textContent = "Unauthorized. Please login as admin.";
    return;
  }

  const fileInput = document.getElementById("excelFile");
  const file = fileInput.files[0];

  if (!file) {
    uploadMessage.textContent = "Please choose an Excel file first.";
    return;
  }

  const reader = new FileReader();

  reader.onload = (loadEvent) => {
    try {
      const data = new Uint8Array(loadEvent.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

      if (!rows.length) {
        uploadMessage.textContent = "No rows found in file.";
        return;
      }

      let successCount = 0;
      let failCount = 0;

      rows.forEach((row) => {
        const result = upsertCourseResult(
          row.studentId,
          row.name,
          row.semester,
          row.course,
          row.grade,
          row.point
        );

        if (result.ok) {
          successCount += 1;
        } else {
          failCount += 1;
        }
      });

      uploadMessage.textContent = `Upload complete. Success: ${successCount}, Failed: ${failCount}`;
      fileInput.value = "";
    } catch (error) {
      uploadMessage.textContent = "Could not read file. Check Excel format and column names.";
    }
  };

  reader.readAsArrayBuffer(file);
});

updateAdminVisibility();
