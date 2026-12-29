import Department from "@/models/Department";
import Designation from "@/models/Designation";

const DEFAULT_DEPARTMENTS = [
  {
    name: "Engineering",
    code: "ENG",
    description: "Software development, infrastructure and technical operations.",
  },
  {
    name: "Sales",
    code: "SALES",
    description: "Business development, account management and revenue growth.",
  },
  {
    name: "Operations",
    code: "OPS",
    description: "Day-to-day business operations and process management.",
  },
  {
    name: "Human Resources",
    code: "HR",
    description: "Talent acquisition, employee engagement and people operations.",
  },
  {
    name: "Finance",
    code: "FIN",
    description: "Accounting, budgeting, payroll and financial planning.",
  },
  {
    name: "Marketing",
    code: "MKT",
    description: "Brand, growth marketing and communications.",
  },
  {
    name: "Customer Support",
    code: "CS",
    description: "Customer success, support and client servicing.",
  },
  {
    name: "Product Management",
    code: "PM",
    description: "Product strategy, roadmap and delivery.",
  },
];

const DEFAULT_DESIGNATIONS: Record<string, { name: string; code: string; description: string }[]> = {
  Engineering: [
    { name: "Software Engineer", code: "SE", description: "Builds and maintains software applications." },
    { name: "Senior Software Engineer", code: "SSE", description: "Leads engineering initiatives and mentors juniors." },
    { name: "Frontend Developer", code: "FE", description: "Develops client-side web interfaces." },
    { name: "Backend Developer", code: "BE", description: "Develops server-side services and APIs." },
    { name: "DevOps Engineer", code: "DEVOPS", description: "Manages CI/CD, cloud infrastructure and deployment." },
    { name: "QA Engineer", code: "QA", description: "Ensures product quality through testing." },
    { name: "Engineering Manager", code: "EM", description: "Manages engineering teams and delivery." },
  ],
  Sales: [
    { name: "Sales Executive", code: "SALESEXEC", description: "Drives new business and manages sales pipeline." },
    { name: "Senior Sales Executive", code: "SSE2", description: "Senior sales professional handling key accounts." },
    { name: "Inside Sales Representative", code: "ISR", description: "Handles inbound leads and outbound prospecting." },
    { name: "Account Executive", code: "AE", description: "Owns client relationships and revenue growth." },
    { name: "Sales Manager", code: "SM", description: "Leads sales team and revenue targets." },
  ],
  Operations: [
    { name: "Operations Executive", code: "OPSEXEC", description: "Executes day-to-day operational tasks." },
    { name: "Operations Manager", code: "OPSMGR", description: "Manages operational workflows and teams." },
    { name: "Operations Analyst", code: "OPSANALYST", description: "Analyzes operational data and improves processes." },
    { name: "Logistics Coordinator", code: "LOGISTICS", description: "Coordinates supply chain and logistics." },
  ],
  "Human Resources": [
    { name: "HR Executive", code: "HREXEC", description: "Supports recruitment, onboarding and employee relations." },
    { name: "HR Manager", code: "HRMGR", description: "Leads HR operations and talent strategy." },
    { name: "Recruiter", code: "RECRUITER", description: "Sources and hires top talent." },
    { name: "HR Generalist", code: "HRGEN", description: "Handles broad HR functions and employee support." },
  ],
  Finance: [
    { name: "Accountant", code: "ACCT", description: "Manages day-to-day accounting and bookkeeping." },
    { name: "Finance Executive", code: "FINEXEC", description: "Handles invoicing, payments and reconciliation." },
    { name: "Financial Analyst", code: "FINANALYST", description: "Analyzes financial data and prepares reports." },
    { name: "Finance Manager", code: "FINMGR", description: "Leads finance operations and reporting." },
  ],
  Marketing: [
    { name: "Marketing Executive", code: "MKTEXEC", description: "Executes marketing campaigns and initiatives." },
    { name: "Digital Marketing Specialist", code: "DMS", description: "Manages digital channels and paid campaigns." },
    { name: "Content Writer", code: "CONTENT", description: "Creates marketing content and copy." },
    { name: "Marketing Manager", code: "MKTMGR", description: "Leads brand strategy and marketing team." },
  ],
  "Customer Support": [
    { name: "Support Executive", code: "SUPEXEC", description: "Handles customer queries and tickets." },
    { name: "Customer Success Manager", code: "CSM", description: "Ensures customer satisfaction and retention." },
    { name: "Support Team Lead", code: "SUPTL", description: "Manages support team and KPIs." },
  ],
  "Product Management": [
    { name: "Product Manager", code: "PDM", description: "Owns product roadmap and feature delivery." },
    { name: "Senior Product Manager", code: "SPDM", description: "Leads complex product initiatives." },
    { name: "Product Analyst", code: "PDANALYST", description: "Analyzes product metrics and user behavior." },
    { name: "UI/UX Designer", code: "UX", description: "Designs intuitive and beautiful user experiences." },
  ],
};

export async function seedDefaultOrgStructure() {
  for (const deptData of DEFAULT_DEPARTMENTS) {
    const existingDept = await Department.findOne({ code: deptData.code });
    let departmentId;

    if (existingDept) {
      departmentId = existingDept._id;
    } else {
      const dept = await Department.create(deptData);
      departmentId = dept._id;
    }

    // Seed designations for this department
    const designations = DEFAULT_DESIGNATIONS[deptData.name] || [];
    for (const desigData of designations) {
      const existingDesig = await Designation.findOne({
        name: desigData.name,
        departmentId,
      });

      if (!existingDesig) {
        await Designation.create({
          ...desigData,
          departmentId,
        });
      }
    }
  }
}