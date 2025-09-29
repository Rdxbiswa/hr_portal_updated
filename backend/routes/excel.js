const ExcelJS = require('exceljs');

const createExcelFile = async (filePath) => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Onboarding Data');

    worksheet.columns = [
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Phone', key: 'phone', width: 15 },
        { header: 'OTP', key: 'otp', width: 10 },
        { header: 'Timestamp', key: 'timestamp', width: 20 },
    ];

    await workbook.xlsx.writeFile(filePath);
};

const appendDataToExcel = async (filePath, data) => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    const worksheet = workbook.getWorksheet('Onboarding Data');

    worksheet.addRow(data);
    await workbook.xlsx.writeFile(filePath);
};

const readExcelData = async (filePath) => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);
    const worksheet = workbook.getWorksheet('Onboarding Data');

    const data = [];
    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        data.push(row.values);
    });

    return data.slice(1); // Exclude header row
};

module.exports = {
    createExcelFile,
    appendDataToExcel,
    readExcelData,
};
