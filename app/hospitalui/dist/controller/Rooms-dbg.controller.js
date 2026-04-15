sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "hospitalui/model/formatter"
], (Controller, Fragment, JSONModel, Filter, FilterOperator, MessageBox, MessageToast, formatter) => {
    "use strict";

    return Controller.extend("hospitalui.controller.Rooms", {
        formatter: formatter,

        onInit() {
            const oImageModel = new sap.ui.model.json.JSONModel({
                hospitalImage: sap.ui.require.toUrl("hospitalui/images/hospital.png")
            });
            this.getView().setModel(oImageModel, "imageModel");
            this._pRoomHistoryDialog = Fragment.load({
                id: this.getView().getId(),
                name: "hospitalui.view.fragments.RoomHistoryDialog",
                controller: this
            }).then((oDialog) => {
                this.getView().addDependent(oDialog);
                return oDialog;
            });

            this._pBookRoomDialog = Fragment.load({
                id: this.getView().getId(),
                name: "hospitalui.view.fragments.BookRoomDialog",
                controller: this
            }).then((oDialog) => {
                this.getView().addDependent(oDialog);
                return oDialog;
            });

            this.getView().setModel(new JSONModel({
                roomNumber: "",
                admissions: []
            }), "history");

            this.getView().setModel(new JSONModel({
                patientId: "",
                admitDate: "",
                dischargeDate: "",
                admissionReason: "",
                advanceAmount: "",
                availableRooms: [],
                selectedRoomId: ""
            }), "roomBooking");
        },

        onNavBack() {
            this.getOwnerComponent().getRouter().navTo("Routemain", {}, true);
        },

        onRoomSearch(oEvent) {
            const sValue = oEvent.getParameter("newValue");
            const oBinding = this.byId("roomCardsBox").getBinding("items");

            if (sValue) {
                oBinding.filter([
                    new Filter({
                        filters: [
                            new Filter("roomNumber", FilterOperator.Contains, sValue),
                            new Filter("wardName", FilterOperator.Contains, sValue),
                            new Filter("roomType", FilterOperator.Contains, sValue)
                        ],
                        and: false
                    })
                ]);
            } else {
                oBinding.filter([]);
            }
        },

        async onShowRoomHistory(oEvent) {
            const oRoom = oEvent.getSource().getBindingContext().getObject();
            const oModel = this.getOwnerComponent().getModel();
            const oHistoryModel = this.getView().getModel("history");

            try {
                const aAdmissionContexts = await oModel.bindList("/Admissions").requestContexts(0, 200);
                const aPatientContexts = await oModel.bindList("/Patients").requestContexts(0, 200);

                const aAdmissions = aAdmissionContexts.map((oCtx) => oCtx.getObject());
                const aPatients = aPatientContexts.map((oCtx) => oCtx.getObject());

                const mPatients = {};
                aPatients.forEach((oPatient) => {
                    mPatients[oPatient.ID] = oPatient.fullName;
                });

                const aRoomAdmissions = aAdmissions
                    .filter((oAdmission) => oAdmission.room_ID === oRoom.ID)
                    .map((oAdmission) => ({
                        ...oAdmission,
                        patientName: mPatients[oAdmission.patient_ID] || oAdmission.patient_ID
                    }))
                    .sort((a, b) => new Date(b.admitDate) - new Date(a.admitDate));

                oHistoryModel.setProperty("/roomNumber", oRoom.roomNumber);
                oHistoryModel.setProperty("/admissions", aRoomAdmissions);

                const oDialog = await this._pRoomHistoryDialog;
                oDialog.open();
            } catch (oError) {
                console.error("Failed to load room history:", oError);
            }
        },

        onCloseRoomHistoryDialog() {
            this._pRoomHistoryDialog.then((oDialog) => oDialog.close());
        },

        async onOpenBookRoomDialog() {
            this.getView().getModel("roomBooking").setData({
                patientId: "",
                admitDate: "",
                dischargeDate: "",
                admissionReason: "",
                advanceAmount: "",
                availableRooms: [],
                selectedRoomId: ""
            });

            const oDialog = await this._pBookRoomDialog;
            oDialog.open();
        },

        async onCheckAvailableRooms() {
            const oBookingModel = this.getView().getModel("roomBooking");
            const oData = oBookingModel.getData();
            const oModel = this.getOwnerComponent().getModel();

            if (!oData.admitDate) {
                MessageBox.warning("Please select Admit Date first.");
                return;
            }

            const oNewAdmit = new Date(oData.admitDate);
            const oNewDischarge = oData.dischargeDate ? new Date(oData.dischargeDate) : null;

            if (oNewDischarge && oNewDischarge < oNewAdmit) {
                MessageBox.error("Discharge Date cannot be earlier than Admit Date.");
                return;
            }

            try {
                const aRoomContexts = await oModel.bindList("/Rooms").requestContexts(0, 200);
                const aAdmissionContexts = await oModel.bindList("/Admissions").requestContexts(0, 200);

                const aRooms = aRoomContexts.map((oCtx) => oCtx.getObject());
                const aAdmissions = aAdmissionContexts.map((oCtx) => oCtx.getObject());

                const aAvailableRooms = aRooms.filter((oRoom) => {
                    if (!oRoom.isAvailable) {
                        return false;
                    }

                    const aSameRoomAdmissions = aAdmissions.filter((oAdmission) => oAdmission.room_ID === oRoom.ID);

                    const bHasOverlap = aSameRoomAdmissions.some((oAdmission) => {
                        const oExistingAdmit = new Date(oAdmission.admitDate);
                        const oExistingDischarge = oAdmission.dischargeDate ? new Date(oAdmission.dischargeDate) : null;

                        if (!oNewDischarge) {
                            return !oExistingDischarge || oExistingDischarge >= oNewAdmit;
                        }

                        if (!oExistingDischarge) {
                            return oExistingAdmit <= oNewDischarge;
                        }

                        return (
                            oExistingAdmit <= oNewDischarge &&
                            oExistingDischarge >= oNewAdmit
                        );
                    });

                    return !bHasOverlap;
                });

                oBookingModel.setProperty("/availableRooms", aAvailableRooms);
                oBookingModel.setProperty("/selectedRoomId", "");

                if (!aAvailableRooms.length) {
                    MessageBox.information("No rooms are available for the selected dates.");
                }
            } catch (oError) {
                console.error("Failed to check available rooms:", oError);
                MessageBox.error("Unable to check room availability.");
            }
        },

        async onConfirmRoomBooking() {
            const oBookingModel = this.getView().getModel("roomBooking");
            const oData = oBookingModel.getData();
            const oModel = this.getOwnerComponent().getModel();

            if (!oData.patientId || !oData.admitDate || !oData.admissionReason || !oData.selectedRoomId) {
                MessageBox.warning("Please fill Patient, Admit Date, Admission Reason and select a Room.");
                return;
            }

            const oAdmitDate = new Date(oData.admitDate);
            const oDischargeDate = oData.dischargeDate ? new Date(oData.dischargeDate) : null;

            if (oDischargeDate && oDischargeDate < oAdmitDate) {
                MessageBox.error("Discharge Date cannot be earlier than Admit Date.");
                return;
            }

            try {
                const oListBinding = oModel.bindList("/Admissions");

                const oContext = oListBinding.create({
                    admitDate: oData.admitDate,
                    dischargeDate: oData.dischargeDate || null,
                    admissionReason: oData.admissionReason,
                    status: oData.dischargeDate ? "D" : "A",
                    advanceAmount: parseFloat(oData.advanceAmount || 0),
                    patient_ID: oData.patientId,
                    room_ID: oData.selectedRoomId
                });

                await oContext.created();

                const oDialog = await this._pBookRoomDialog;
                oDialog.close();

                MessageToast.show("Room booked successfully.");
            } catch (oError) {
                console.error("Failed to create admission:", oError);
                MessageBox.error("Failed to book room.");
            }
        },

        onCloseBookRoomDialog() {
            this._pBookRoomDialog.then((oDialog) => oDialog.close());
        },

        onExit() {
            if (this._pRoomHistoryDialog) {
                this._pRoomHistoryDialog.then((oDialog) => oDialog.destroy());
                this._pRoomHistoryDialog = null;
            }
            if (this._pBookRoomDialog) {
                this._pBookRoomDialog.then((oDialog) => oDialog.destroy());
                this._pBookRoomDialog = null;
            }
        }
    });
});