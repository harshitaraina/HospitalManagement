sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/routing/History",
    "sap/ui/core/Fragment",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "hospitalui/model/formatter"
], (Controller, History, Fragment, JSONModel, MessageBox, MessageToast, formatter) => {
    "use strict";

    return Controller.extend("hospitalui.controller.PatientDetail", {
        formatter: formatter,

        onInit() {
            this.getView().setModel(new JSONModel({
                summary: {
                    totalAppointments: 0,
                    completedAppointments: 0,
                    bookedAppointments: 0
                }
            }), "detail");

            this.getView().setModel(new JSONModel({}), "patient");

            const oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("RoutePatientDetail").attachPatternMatched(this._onObjectMatched, this);

            this._pAppointmentDialog = Fragment.load({
                id: this.getView().getId(),
                name: "hospitalui.view.fragments.AppointmentDialog",
                controller: this
            }).then((oDialog) => {
                this.getView().addDependent(oDialog);
                this._oAppointmentDialog = oDialog;
                return oDialog;
            });
            const sPhotoFileName = this.getView().getModel("patient").getProperty("/photoFileName");

            const sImagePath = sPhotoFileName
                ? sap.ui.require.toUrl("hospitalui/images/" + sPhotoFileName)
                : sap.ui.require.toUrl("hospitalui/images/default.png");

            const oImageModel = new sap.ui.model.json.JSONModel({
                hospitalImage: sap.ui.require.toUrl("hospitalui/images/hospital.png"),
                personImage: sImagePath
            });

            this.getView().setModel(oImageModel, "imageModel");
        },

        // async _onObjectMatched(oEvent) {
        //     const sPatientId = oEvent.getParameter("arguments").patientId;
        //     const oModel = this.getOwnerComponent().getModel();
        //     const oPatientModel = this.getView().getModel("patient");
        //     const oDetailModel = this.getView().getModel("detail");

        //     try {
        //         const oPatient = await oModel.bindContext(`/Patients('${sPatientId}')`).requestObject();

        //         const aAppointmentContexts = await oModel.bindList("/Appointments").requestContexts(0, 200);
        //         const aDoctorContexts = await oModel.bindList("/Doctors").requestContexts(0, 200);
        //         const aAdmissionContexts = await oModel.bindList("/Admissions").requestContexts(0, 200);
        //         const aRoomContexts = await oModel.bindList("/Rooms").requestContexts(0, 200);

        //         const aAppointments = aAppointmentContexts
        //             .map((oCtx) => oCtx.getObject())
        //             .filter((oApp) => oApp.patient_ID === sPatientId);

        //         const mDoctors = {};
        //         aDoctorContexts.forEach((oCtx) => {
        //             const oDoctor = oCtx.getObject();
        //             mDoctors[oDoctor.ID] = oDoctor;
        //         });

        //         const aAppointmentsWithDoctor = aAppointments.map((oApp) => ({
        //             ...oApp,
        //             doctor: mDoctors[oApp.doctor_ID] || {}
        //         }));

        //         const mRooms = {};
        //         aRoomContexts.forEach((oCtx) => {
        //             const oRoom = oCtx.getObject();
        //             mRooms[oRoom.ID] = oRoom;
        //         });

        //         const aAdmissions = aAdmissionContexts
        //             .map((oCtx) => oCtx.getObject())
        //             .filter((oAdmission) => oAdmission.patient_ID === sPatientId)
        //             .map((oAdmission) => ({
        //                 ...oAdmission,
        //                 room: mRooms[oAdmission.room_ID] || {}
        //             }))
        //             .sort((a, b) => new Date(b.admitDate) - new Date(a.admitDate));

        //         oPatientModel.setData({
        //             ...oPatient,
        //             appointments: aAppointmentsWithDoctor,
        //             admissions: aAdmissions
        //         });

        //         const sPhotoFileName = this.getView().getModel("patient").getProperty("/photoFileName");

        //         const sImagePath = sPhotoFileName && sPhotoFileName.trim()
        //             ? sap.ui.require.toUrl("hospitalui/images/" + sPhotoFileName.trim())
        //             : sap.ui.require.toUrl("hospitalui/images/default.png");

        //         this.getView().getModel("imageModel").setProperty("/personImage", sImagePath);
                
        //         const iTotal = aAppointmentsWithDoctor.length;
        //         const iCompleted = aAppointmentsWithDoctor.filter((o) => o.status === "C").length;
        //         const iBooked = aAppointmentsWithDoctor.filter((o) => o.status === "B").length;

        //         oDetailModel.setProperty("/summary/totalAppointments", iTotal);
        //         oDetailModel.setProperty("/summary/completedAppointments", iCompleted);
        //         oDetailModel.setProperty("/summary/bookedAppointments", iBooked);
        //     } catch (oError) {
        //         console.error("Failed to load patient details:", oError);
        //     }
        // },

        async _onObjectMatched(oEvent) {
            const sPatientId = oEvent.getParameter("arguments").patientId;
            await this._reloadPatientDetails(sPatientId);
        },

        onDischargePatientPress(oEvent) {
            const oContext = oEvent.getSource().getBindingContext("patient");

            if (!oContext) {
                return;
            }

            const oAdmission = oContext.getObject();

            MessageBox.confirm(
                "Do you want to discharge this patient?",
                {
                    actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
                    emphasizedAction: MessageBox.Action.OK,
                    onClose: async (sAction) => {
                        if (sAction !== MessageBox.Action.OK) {
                            return;
                        }

                        try {
                            const oModel = this.getOwnerComponent().getModel();

                            // 1. Update admission
                            const oAdmissionBinding = oModel.bindContext(`/Admissions('${oAdmission.ID}')`);
                            await oAdmissionBinding.requestObject();

                            const oAdmissionContext = oAdmissionBinding.getBoundContext();

                            const sToday = new Date().toISOString().split("T")[0];

                            oAdmissionContext.setProperty("dischargeDate", sToday);
                            oAdmissionContext.setProperty("status", "D");

                            // 2. Update room as available
                            if (oAdmission.room_ID) {
                                const oRoomBinding = oModel.bindContext(`/Rooms('${oAdmission.room_ID}')`);
                                await oRoomBinding.requestObject();

                                const oRoomContext = oRoomBinding.getBoundContext();
                                oRoomContext.setProperty("isAvailable", true);
                            }

                            MessageToast.show("Patient discharged successfully.");

                            // 3. Reload page data
                            const sPatientId = this.getView().getModel("patient").getProperty("/ID");
                            await this._reloadPatientDetails(sPatientId);

                        } catch (oError) {
                            console.error("Failed to discharge patient:", oError);
                            MessageBox.error("Failed to discharge patient.");
                        }
                    }
                }
            );
        },
        
        async _reloadPatientDetails(sPatientId) {
            const oModel = this.getOwnerComponent().getModel();
            const oPatientModel = this.getView().getModel("patient");
            const oDetailModel = this.getView().getModel("detail");

            try {
                const oPatient = await oModel.bindContext(`/Patients('${sPatientId}')`).requestObject();

                const aAppointmentContexts = await oModel.bindList("/Appointments").requestContexts(0, 200);
                const aDoctorContexts = await oModel.bindList("/Doctors").requestContexts(0, 200);
                const aAdmissionContexts = await oModel.bindList("/Admissions").requestContexts(0, 200);
                const aRoomContexts = await oModel.bindList("/Rooms").requestContexts(0, 200);

                const aAppointments = aAppointmentContexts
                    .map((oCtx) => oCtx.getObject())
                    .filter((oApp) => oApp.patient_ID === sPatientId);

                const mDoctors = {};
                aDoctorContexts.forEach((oCtx) => {
                    const oDoctor = oCtx.getObject();
                    mDoctors[oDoctor.ID] = oDoctor;
                });

                const aAppointmentsWithDoctor = aAppointments.map((oApp) => ({
                    ...oApp,
                    doctor: mDoctors[oApp.doctor_ID] || {}
                }));

                const mRooms = {};
                aRoomContexts.forEach((oCtx) => {
                    const oRoom = oCtx.getObject();
                    mRooms[oRoom.ID] = oRoom;
                });

                const aAdmissions = aAdmissionContexts
                    .map((oCtx) => oCtx.getObject())
                    .filter((oAdmission) => oAdmission.patient_ID === sPatientId)
                    .map((oAdmission) => ({
                        ...oAdmission,
                        room: mRooms[oAdmission.room_ID] || {}
                    }))
                    .sort((a, b) => new Date(b.admitDate) - new Date(a.admitDate));

                oPatientModel.setData({
                    ...oPatient,
                    appointments: aAppointmentsWithDoctor,
                    admissions: aAdmissions
                });

                const sPhotoFileName = this.getView().getModel("patient").getProperty("/photoFileName");

                const sImagePath = sPhotoFileName && sPhotoFileName.trim()
                    ? sap.ui.require.toUrl("hospitalui/images/" + sPhotoFileName.trim())
                    : sap.ui.require.toUrl("hospitalui/images/default.png");

                this.getView().getModel("imageModel").setProperty("/personImage", sImagePath);

                const iTotal = aAppointmentsWithDoctor.length;
                const iCompleted = aAppointmentsWithDoctor.filter((o) => o.status === "C").length;
                const iBooked = aAppointmentsWithDoctor.filter((o) => o.status === "B").length;

                oDetailModel.setProperty("/summary/totalAppointments", iTotal);
                oDetailModel.setProperty("/summary/completedAppointments", iCompleted);
                oDetailModel.setProperty("/summary/bookedAppointments", iBooked);
            } catch (oError) {
                console.error("Failed to reload patient details:", oError);
            }
        },

        async onAppointmentPress(oEvent) {
            const oItem = oEvent.getSource();
            const oContext = oItem.getBindingContext("patient");

            if (!oContext) {
                return;
            }

            const oAppointment = oContext.getObject();
            const oModel = this.getOwnerComponent().getModel();

            const oDoctorBinding = oAppointment.doctor_ID
                ? oModel.bindContext(`/Doctors('${oAppointment.doctor_ID}')`)
                : null;
            const oDoctor = oDoctorBinding ? await oDoctorBinding.requestObject() : null;

            const aTreatmentContexts = await oModel.bindList("/Treatments").requestContexts(0, 200);
            const oTreatment = aTreatmentContexts
                .map((oCtx) => oCtx.getObject())
                .find((oItem) => oItem.appointment_ID === oAppointment.ID) || null;

            let aMedicines = [];
            let oBill = null;

            if (oTreatment) {
                const aMedicineContexts = await oModel.bindList("/Medicines").requestContexts(0, 200);
                aMedicines = aMedicineContexts
                    .map((oCtx) => oCtx.getObject())
                    .filter((oMed) => oMed.treatment_ID === oTreatment.ID);

                const aBillContexts = await oModel.bindList("/Bills").requestContexts(0, 200);
                oBill = aBillContexts
                    .map((oCtx) => oCtx.getObject())
                    .find((oItem) => oItem.treatment_ID === oTreatment.ID) || null;
            }

            const oDialogModel = new sap.ui.model.json.JSONModel({
                ...oAppointment,
                doctor: oDoctor,
                treatment: oTreatment ? {
                    ...oTreatment,
                    medicines: aMedicines,
                    bill: oBill
                } : null
            });

            const oDialog = await this._pAppointmentDialog;
            oDialog.setModel(oDialogModel, "appointment");

            const bHasTreatment = !!(oTreatment && oTreatment.ID);
            const bHasBill = !!(oBill && oBill.ID);

            const oTreatmentPanel = sap.ui.core.Fragment.byId(this.getView().getId(), "treatmentPanel");
            const oMedicinesPanel = sap.ui.core.Fragment.byId(this.getView().getId(), "medicinesPanel");
            const oBillPanel = sap.ui.core.Fragment.byId(this.getView().getId(), "billPanel");
            const oNoTreatmentStrip = sap.ui.core.Fragment.byId(this.getView().getId(), "noTreatmentStrip");

            if (oTreatmentPanel) {
                oTreatmentPanel.setVisible(bHasTreatment);
            }

            if (oMedicinesPanel) {
                oMedicinesPanel.setVisible(bHasTreatment);
            }

            if (oBillPanel) {
                oBillPanel.setVisible(bHasBill);
            }

            if (oNoTreatmentStrip) {
                oNoTreatmentStrip.setVisible(!bHasTreatment);
            }

            oDialog.open();
        },

        onCloseAppointmentDialog() {
            if (this._oAppointmentDialog) {
                this._oAppointmentDialog.close();
            }
        },

        onNavBack() {
            const oHistory = History.getInstance();
            const sPreviousHash = oHistory.getPreviousHash();

            if (sPreviousHash !== undefined) {
                window.history.go(-1);
            } else {
                this.getOwnerComponent().getRouter().navTo("Routemain", {}, true);
            }
        },

        onExit() {
            if (this._oAppointmentDialog) {
                this._oAppointmentDialog.destroy();
                this._oAppointmentDialog = null;
            }
        }
    });
});