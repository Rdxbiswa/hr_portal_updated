import React, { useState } from "react";
import "./OnboardingForm.css";

const initialState = {
  firstName: "",
  middleName: "",
  lastName: "",
  fatherFirstName: "",
  fatherMiddleName: "",
  fatherLastName: "",
  motherFirstName: "",
  motherMiddleName: "",
  motherLastName: "",
  maritalStatus: "",
  spouseFirstName: "",
  spouseMiddleName: "",
  spouseLastName: "",
  dob: "",
  doj: "",
  designation: "",
  department: "",
  importExport: "",
  reportingManager: "",
  company: "",
  workLocation: "",
  tshirtSize: "",
  gender: "",
  personalContactNo: "",
  emergencyContactNo: "",
  emergencyRelation: "",
  emergencyName: "",
  personalMailId: "",
  bloodGroup: "",
  residentAddress: "",
  location: "",
  pan: "",
  aadharNo: "",
  firstTimeEmployment: "",
  previousEpsDeduction: "",
  previousUanNo: "",
  nameAsPerBank: "",
  bankAccountNo: "",
  ifscCode: "",
  bankAccountBranch: "",
  nomineeAadharName: "",
  nomineeAadharNo: "",
  nomineePanName: "",
  nomineePanNo: "",
  nomineeDob: "",
  permanentAddress: "",
  permanentPincode: "",
  // Document uploads
  aadharCardFile: null,
  panCardFile: null,
  cancelledChequeFile: null,
  passportPhotoFile: null,
  pfPassbookFile: null,
  pfNomineeAadharFile: null,
  esicAllMemberAadharFile: null,
  fatherAadharFile: null,
  motherAadharFile: null,
  wifeAadharFile: null,
  husbandAadharFile: null,
  children1AadharFile: null,
  children2AadharFile: null,
  children3AadharFile: null,
  experienceLetterFile: null,
  marksheet10File: null,
  marksheet12File: null,
  graduationMarksheetFile: null,
  postGraduateCertificateFile: null,
  mbaCertificateFile: null,
  professionalQualificationFile: null,
  last3MonthsSalarySlipFile: null,
};

const requiredFields = [
  "firstName", "lastName", "fatherFirstName", "fatherLastName", "motherFirstName", "motherLastName",
  "maritalStatus", "dob", "doj", "designation", "department", "importExport", "reportingManager",
  "company", "workLocation", "tshirtSize", "gender", "personalContactNo", "emergencyContactNo",
  "emergencyRelation", "emergencyName", "personalMailId", "bloodGroup", "residentAddress", "location",
  "pan", "aadharNo", "firstTimeEmployment", "previousEpsDeduction", "nameAsPerBank", "bankAccountNo",
  "ifscCode", "bankAccountBranch", "nomineeAadharName", "nomineeAadharNo", "nomineeDob",
  "permanentAddress", "permanentPincode",
  // Document uploads
  "aadharCardFile", "panCardFile", "cancelledChequeFile", "passportPhotoFile", "pfPassbookFile",
  "pfNomineeAadharFile", "fatherAadharFile", "motherAadharFile",
  "wifeAadharFile", "husbandAadharFile", "children1AadharFile", "children2AadharFile", "children3AadharFile",
  "experienceLetterFile", "marksheet10File", "marksheet12File", "graduationMarksheetFile",
  "postGraduateCertificateFile", "mbaCertificateFile", "professionalQualificationFile", "last3MonthsSalarySlipFile"
];

function OnboardingForm() {
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [submitMsg, setSubmitMsg] = useState("");
  const [step, setStep] = useState(1);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // const validate = () => {

  //   const newErrors = {};
  //   requiredFields.forEach((field) => {
  //     if (!form[field]) {
  //       newErrors[field] = "Required";
  //     }
  //   });

  //   if (form.aadharCardFile && form.aadharCardFile.size > 1024 * 1024) {
  //     newErrors.aadharCardFile = "File must be less than 1MB";
  //   }
  //   if (form.panCardFile && form.panCardFile.size > 1024 * 1024) {
  //     newErrors.panCardFile = "File must be less than 1MB";
  //   }

  //   return newErrors;
  // };

  const validate = () => {
  const newErrors = {};
  const missingFields = [];

  requiredFields.forEach((field) => {
    if (!form[field]) {
      newErrors[field] = "Required";
      missingFields.push(field);
    }
  });

  // Check file size limits
  if (form.aadharCardFile && form.aadharCardFile.size > 1024 * 1024) {
    newErrors.aadharCardFile = "File must be less than 1MB";
  }

  if (form.panCardFile && form.panCardFile.size > 1024 * 1024) {
    newErrors.panCardFile = "File must be less than 1MB";
  }

  // ✅ Log missing fields to the console
  if (missingFields.length > 0) {
    console.warn("Missing required fields:", missingFields);
  }

  return newErrors;
};


  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const file = files[0];
    if (file && file.size > 1024 * 1024) {
      setErrors((prev) => ({ ...prev, [name]: "File must be less than 1MB" }));
    } else {
      setForm((prev) => ({ ...prev, [name]: file }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validate();
    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      setSubmitMsg("");
      try {
        const formData = new FormData();
        Object.entries(form).forEach(([key, value]) => {
          formData.append(key, value);
        });

        const res = await fetch("http://localhost:4000/api/onboarding", {
          method: "POST",
          body: formData,
        });

        setSubmitMsg(res.ok ? "Form submitted successfully!" : "Submission failed.");
      } catch {
        setSubmitMsg("Submission failed.");
      }
    } else {
      setSubmitMsg("Please fill all required fields.");
    }
  };

  const renderInput = (label, name, type = "text", isRequired = false) => (
    <div className="form-group">
      <label>{label}{isRequired && <span className="required">*</span>}</label>
      <input
        name={name}
        type={type}
        value={form[name] || ""}
        onChange={handleChange}
      />
      {errors[name] && <span className="error">{errors[name]}</span>}
    </div>
  );

  const renderSelect = (label, name, options, isRequired = false) => (
    <div className="form-group">
      <label>{label}{isRequired && <span className="required">*</span>}</label>
      <select name={name} value={form[name] || ""} onChange={handleChange}>
        <option value="">Select</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      {errors[name] && <span className="error">{errors[name]}</span>}
    </div>
  );

  const renderFile = (label, name) => (
    <div className="form-group">
      <label>{label}<span className="required">*</span></label>
      <input type="file" name={name} accept=".pdf,.jpeg,.jpg,.png,.tiff" onChange={handleFileChange} />
      {errors[name] && <span className="error">{errors[name]}</span>}
    </div>
  );

  // Step validation fields
  const stepFields = [
    // Step 1: Personal Details
    [
      "firstName", "lastName", "fatherFirstName", "fatherLastName", "motherFirstName", "motherLastName", "dob", "doj", "designation", "department", "importExport", "reportingManager",
      "company", "workLocation", "tshirtSize", "gender", "personalContactNo", "emergencyContactNo",
      "emergencyRelation", "emergencyName", "personalMailId", "bloodGroup", "residentAddress", "location",
      "pan", "aadharNo"
    ],
    // Step 2: EPFO Details
    [
      "firstTimeEmployment", "previousEpsDeduction", "nameAsPerBank", "bankAccountNo",
      "ifscCode", "bankAccountBranch"
    ],
    // Step 3: Nominee Details
    [
      "nomineeAadharName", "nomineeAadharNo", "nomineeDob"
    ],
    // Step 4: ESIC Details
    [
      "permanentAddress", "permanentPincode"
    ],
    // Step 5: Document Uploads
      [
        "aadharCardFile", "panCardFile"
      ]
  ];

  const validateStep = () => {
    const newErrors = {};
    stepFields[step - 1].forEach((field) => {
      if (!form[field]) {
        newErrors[field] = "Required";
      }
    });
    // File size checks for step 5
    if (step === 5) {
      if (form.aadharCardFile && form.aadharCardFile.size > 1024 * 1024) {
        newErrors.aadharCardFile = "File must be less than 1MB";
      }
      if (form.panCardFile && form.panCardFile.size > 1024 * 1024) {
        newErrors.panCardFile = "File must be less than 1MB";
      }
    }
    return newErrors;
  };

  const handleNext = (e) => {
    e.preventDefault();
    const newErrors = validateStep();
    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      setErrors({});
      setStep(step + 1);
    }
  };

  const handlePrev = (e) => {
    e.preventDefault();
    setStep(step - 1);
  };

  return (
    <div className="form-container">
      <h2>Employee Onboarding Form</h2>
      <form onSubmit={step === 5 ? handleSubmit : handleNext}>
        {step === 1 && (
          <>
            <h4>Name</h4>
            {renderInput("First Name", "firstName", "text", true)}
            {renderInput("Middle Name", "middleName")}
            {renderInput("Last Name", "lastName", "text", true)}

            <h4>Father's Name</h4>
            {renderInput("Father's First Name", "fatherFirstName", "text", true)}
            {renderInput("Father's Middle Name", "fatherMiddleName")}
            {renderInput("Father's Last Name", "fatherLastName", "text", true)}

            <h4>Mother's Name</h4>
            {renderInput("Mother's First Name", "motherFirstName", "text", true)}
            {renderInput("Mother's Middle Name", "motherMiddleName")}
            {renderInput("Mother's Last Name", "motherLastName", "text", true)}

            {renderSelect("Marital Status", "maritalStatus", ["Married", "Unmarried", "Divorced", "Widowed", "Widower"], true)}

            <h4>Spouse Name</h4>
            {renderInput("Spouse First Name", "spouseFirstName")}
            {renderInput("Spouse Middle Name", "spouseMiddleName")}
            {renderInput("Spouse Last Name", "spouseLastName")}

            {renderInput("Date of Birth", "dob", "date", true)}
            {renderInput("Date of Joining", "doj", "date", true)}
            {/* Completed Years, Date Of Confirmation - Not Required */}
            {renderInput("Designation", "designation", "text", true)}
            {renderInput("Department", "department", "text", true)}
            {renderSelect("Import/Export", "importExport", ["Import", "Export", "Import-Export"], true)}
            {renderInput("Reporting Manager", "reportingManager", "text", true)}
            {renderSelect("Company", "company", ["GML", "ILS", "Fidelity", "ILSPL"], true)}
            {renderInput("Work Location", "workLocation", "text", true)}
            {renderSelect("T-Shirt Size", "tshirtSize", ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "XXXXL", "XXXXXL", "XXXXXXL", "XXXXXXXL"], true)}
            {renderSelect("Gender", "gender", ["Male", "Female", "Transgender"], true)}
            {/* Official Contact No. - Not required */}
            {renderInput("Personal Contact No", "personalContactNo", "text", true)}
            {renderInput("Emergency Contact No", "emergencyContactNo", "text", true)}
            {renderInput("Emergency Relation", "emergencyRelation", "text", true)}
            {renderInput("Emergency Name", "emergencyName", "text", true)}
            {/* OfficialEmailID - Not required */}
            {renderInput("Personal Mail ID", "personalMailId", "email", true)}
            {renderInput("Blood Group", "bloodGroup", "text", true)}
            {renderInput("Resident Address", "residentAddress", "text", true)}
            {renderInput("Location", "location", "text", true)}
            {renderInput("PAN", "pan", "text", true)}
            {renderInput("Aadhar No", "aadharNo", "text", true)}
          </>
        )}
        {step === 2 && (
          <>
            <h3>EPFO Details</h3>
            {renderSelect("First Time Employment", "firstTimeEmployment", ["Yes", "No"], true)}
            {renderSelect("Previous EPS Deduction", "previousEpsDeduction", ["Yes", "No"], true)}
            {renderInput("Previous UAN No", "previousUanNo")}
            {renderInput("Name As Per Bank", "nameAsPerBank", "text", true)}
            {renderInput("Bank Account No", "bankAccountNo", "text", true)}
            {renderInput("IFSC Code", "ifscCode", "text", true)}
            {renderInput("Bank Account Branch", "bankAccountBranch", "text", true)}
          </>
        )}
        {step === 3 && (
          <>
            <h3>Nominee Details</h3>
            {renderInput("Nominee Name (Aadhar)", "nomineeAadharName", "text", true)}
            {renderInput("Nominee Aadhar No", "nomineeAadharNo", "text", true)}
            {renderInput("Nominee Name (PAN)", "nomineePanName")}
            {renderInput("Nominee PAN No", "nomineePanNo")}
            {renderInput("Nominee DOB", "nomineeDob", "date", true)}
          </>
        )}
        {step === 4 && (
          <>
            <h3>ESIC Details</h3>
            {renderInput("Permanent Address", "permanentAddress", "text", true)}
            {renderInput("Permanent Pincode", "permanentPincode", "text", true)}
          </>
        )}
        {step === 5 && (
          <>
            <h3>Document Uploads</h3>
            {renderFile("Aadhar Card", "aadharCardFile")}
            {renderFile("PAN Card", "panCardFile")}
            {renderFile("Cancelled Cheque", "cancelledChequeFile")}
            {renderFile("Passport Size Photo", "passportPhotoFile")}
            {renderFile("PF Passbook", "pfPassbookFile")}
            {renderFile("PF Nominee Aadhar Card", "pfNomineeAadharFile")}
            {renderFile("Father Aadhar Card", "fatherAadharFile")}
            {renderFile("Mother Aadhar Card", "motherAadharFile")}
            {renderFile("Wife Aadhar Card", "wifeAadharFile")}
            {renderFile("Husband Aadhar Card", "husbandAadharFile")}
            {renderFile("Children 1 Aadhar Card", "children1AadharFile")}
            {renderFile("Children 2 Aadhar Card", "children2AadharFile")}
            {renderFile("Children 3 Aadhar Card", "children3AadharFile")}
            {renderFile("Experience Letter", "experienceLetterFile")}
            {renderFile("10th Marksheet", "marksheet10File")}
            {renderFile("12th Marksheet", "marksheet12File")}
            {renderFile("Graduation Marksheet", "graduationMarksheetFile")}
            {renderFile("Postgraduate Certificate", "postGraduateCertificateFile")}
            {renderFile("MBA Certificate", "mbaCertificateFile")}
            {renderFile("Professional Qualification Certificate", "professionalQualificationFile")}
            {renderFile("Last 3 Months Salary Slip", "last3MonthsSalarySlipFile")}
          </>
        )}

        <div className="submit-section">
          {step > 1 && (
            <button type="button" onClick={handlePrev}>Previous</button>
          )}
          {step < 5 && (
            <button type="submit">Next</button>
          )}
          {step === 5 && (
            <button type="submit">Submit</button>
          )}
          {submitMsg && <div className="submit-msg">{submitMsg}</div>}
        </div>
      </form>
      <div className="step-indicator">Step {step} of 5</div>
    </div>
  );
}

export default OnboardingForm;
