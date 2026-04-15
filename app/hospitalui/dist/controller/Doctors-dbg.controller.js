sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], (Controller, Fragment, JSONModel, Filter, FilterOperator, MessageToast, MessageBox) => {
    "use strict";

    return Controller.extend("hospitalui.controller.Doctors", {
        onInit() {
            const oImageModel = new sap.ui.model.json.JSONModel({
                hospitalImage: sap.ui.require.toUrl("hospitalui/images/hospital.png")
            });
            this.getView().setModel(oImageModel, "imageModel");
            this._pBookAppointmentDialog = Fragment.load({
                id: this.getView().getId(),
                name: "hospitalui.view.fragments.BookAppointmentDialog",
                controller: this
            }).then((oDialog) => {
                this.getView().addDependent(oDialog);
                return oDialog;
            });

            this.getView().setModel(new JSONModel({
                doctorId: "",
                doctorName: "",
                patientId: "",
                appointmentDateTime: "",
                visitReason: "",
                symptoms: "",
                priority: "M"
            }), "booking");
        },

        onNavBack() {
            this.getOwnerComponent().getRouter().navTo("Routemain", {}, true);
        },

        onDoctorSearch(oEvent) {
            const sValue = oEvent.getParameter("newValue");
            const oBinding = this.byId("doctorCardsBox").getBinding("items");

            if (sValue) {
                oBinding.filter([
                    new Filter({
                        filters: [
                            new Filter("fullName", FilterOperator.Contains, sValue),
                            new Filter("specialization", FilterOperator.Contains, sValue)
                        ],
                        and: false
                    })
                ]);
            } else {
                oBinding.filter([]);
            }
        },

        async onBookAppointmentPress(oEvent) {
            const oDoctor = oEvent.getSource().getBindingContext().getObject();
            this.getView().getModel("booking").setData({
                doctorId: oDoctor.ID,
                doctorName: oDoctor.fullName,
                patientId: "",
                appointmentDateTime: "",
                visitReason: "",
                symptoms: "",
                priority: "M"
            });

            const oDialog = await this._pBookAppointmentDialog;
            oDialog.open();
        },

        onCloseBookAppointmentDialog() {
            this._pBookAppointmentDialog.then((oDialog) => oDialog.close());
        },

        async onConfirmBookAppointment() {
            const oData = this.getView().getModel("booking").getData();
            const oModel = this.getOwnerComponent().getModel();

            if (!oData.patientId || !oData.appointmentDateTime || !oData.visitReason) {
                MessageBox.warning("Please fill Patient, Date & Time, and Visit Reason.");
                return;
            }

            try {
                const oListBinding = oModel.bindList("/Appointments");

                const oContext = oListBinding.create({
                    appointmentDateTime: new Date(oData.appointmentDateTime).toISOString(),
                    visitReason: oData.visitReason,
                    status: "B",
                    priority: oData.priority,
                    symptoms: oData.symptoms,
                    patient_ID: oData.patientId,
                    doctor_ID: oData.doctorId
                });

                await oContext.created();

                const oDialog = await this._pBookAppointmentDialog;
                oDialog.close();

                MessageToast.show("Appointment booked successfully.");
            } catch (oError) {
                console.error("Failed to create appointment:", oError);
                MessageBox.error("Failed to book appointment.");
            }
        }
    });
});