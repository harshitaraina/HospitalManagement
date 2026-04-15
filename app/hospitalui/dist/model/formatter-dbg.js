sap.ui.define([], () => {
    "use strict";

    return {
        genderText(sGender) {
            switch (sGender) {
                case "M":
                    return "Male";
                case "F":
                    return "Female";
                default:
                    return sGender || "";
            }
        },

        formatDateTime(sDateTime) {
            if (!sDateTime) {
                return "";
            }
            const oDate = new Date(sDateTime);
            return oDate.toLocaleString("en-IN", {
                day: "numeric",
                month: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true
            });
        },

        appointmentStatusText(sStatus) {
            switch (sStatus) {
                case "B":
                    return "Booked";
                case "C":
                    return "Completed";
                case "X":
                    return "Cancelled";
                default:
                    return sStatus || "";
            }
        },

        appointmentStatusState(sStatus) {
            switch (sStatus) {
                case "B":
                    return "Information";
                case "C":
                    return "Success";
                case "X":
                    return "Error";
                default:
                    return "None";
            }
        },

        priorityText(sPriority) {
            switch (sPriority) {
                case "H":
                    return "High";
                case "M":
                    return "Medium";
                case "L":
                    return "Low";
                default:
                    return sPriority || "";
            }
        },

        priorityState(sPriority) {
            switch (sPriority) {
                case "H":
                    return "Error";
                case "M":
                    return "Warning";
                case "L":
                    return "Success";
                default:
                    return "None";
            }
        },

        roomTypeText(sType) {
            switch (sType) {
                case "G":
                    return "General";
                case "P":
                    return "Private";
                case "I":
                    return "ICU";
                default:
                    return sType || "";
            }
        },

        admissionStatusText(sStatus) {
            switch (sStatus) {
                case "A":
                    return "Admitted";
                case "D":
                    return "Discharged";
                default:
                    return sStatus || "";
            }
        },

        admissionStatusState(sStatus) {
            switch (sStatus) {
                case "A":
                    return "Information";
                case "D":
                    return "Success";
                default:
                    return "None";
            }
        }
    };
});