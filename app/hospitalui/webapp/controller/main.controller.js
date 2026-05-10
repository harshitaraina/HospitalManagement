sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/Fragment",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "hospitalui/model/formatter"
], (Controller, JSONModel, Filter, FilterOperator, Fragment, MessageBox, MessageToast, formatter) => {
    "use strict";

    return Controller.extend("hospitalui.controller.main", {
        formatter: formatter,

        onInit() {
            const oImageModel = new sap.ui.model.json.JSONModel({
                hospitalImage: sap.ui.require.toUrl("hospitalui/images/hospital.png")
            });
            this.getView().setModel(oImageModel, "imageModel");

            const oViewModel = new JSONModel({
                dashboard: {
                    totalPatients: 0,
                    availableDoctors: 0,
                    totalAppointments: 0,
                    availableRooms: 0
                },
                selectedDoctorId: "",
                patientActionsEnabled: false,
                isAdmin: false,
                isUser: false
            });


            const oPatientFormModel = new JSONModel({
                mode: "create",
                dialogTitle: "Create Patient",
                patientId: "",
                fullName: "",
                age: "",
                gender: "M",
                phone: "",
                email: "",
                address: "",
                bloodGroup: "",
                emergencyContact: "",
                isInsured: false,
                photoPreview: "",
                photoData: ""
            });

            this.getView().setModel(oPatientFormModel, "patientForm");

            const oAppointmentsModel = new JSONModel({
                allAppointments: [],
                filteredAppointments: []
            });

            this.getView().setModel(oViewModel, "view");
            this.getView().setModel(oAppointmentsModel, "appointments");

            this._loadCurrentUserInfo();

            const oModel = this.getOwnerComponent().getModel();
            if (oModel) {
                this._loadDashboardCounts();
                this._loadAppointmentsData();
            }
        },

        async _loadCurrentUserInfo() {
            const oModel = this.getOwnerComponent().getModel();
            const oViewModel = this.getView().getModel("view");

            try {
                const oOperation = oModel.bindContext("/getUserInfo(...)");
                await oOperation.execute();

                const oContext = oOperation.getBoundContext();
                const oData = oContext.getObject();

                oViewModel.setProperty("/isAdmin", !!oData.isAdmin);
                oViewModel.setProperty("/isUser", !!oData.isUser);
            } catch (oError) {
                console.error("Failed to load user info:", oError);
                oViewModel.setProperty("/isAdmin", false);
                oViewModel.setProperty("/isUser", true);
            }
        },
        
        onPatientSelectionChange(oEvent) {
            const oListItem = oEvent.getParameter("listItem");
            const oContext = oListItem && oListItem.getBindingContext();
            const oViewModel = this.getView().getModel("view");

            oViewModel.setProperty("/patientActionsEnabled", !!oContext);
        },

        async _getPatientFormDialog() {
            if (!this._pPatientFormDialog) {
                this._pPatientFormDialog = Fragment.load({
                    id: this.getView().getId(),
                    name: "hospitalui.view.fragments.PatientFormDialog",
                    controller: this
                }).then((oDialog) => {
                    this.getView().addDependent(oDialog);
                    return oDialog;
                });
            }

            return this._pPatientFormDialog;
        },

        _resetPatientForm() {
            const oPatientFormModel = this.getView().getModel("patientForm");
            oPatientFormModel.setData({
                mode: "create",
                dialogTitle: "Create Patient",
                patientId: "",
                fullName: "",
                age: "",
                gender: "M",
                phone: "",
                email: "",
                address: "",
                bloodGroup: "",
                emergencyContact: "",
                isInsured: false,
                photoPreview: "",
                photoData: ""
            });
        },

        async onCreatePatientPress() {
            this._resetPatientForm();

            const oDialog = await this._getPatientFormDialog();
            oDialog.open();
        },

        async onUpdatePatientPress() {
            const oTable = this.byId("patientsTable");
            const oSelectedItem = oTable.getSelectedItem();

            if (!oSelectedItem) {
                MessageBox.warning("Please select a patient first.");
                return;
            }

            const oContext = oSelectedItem.getBindingContext();
            const oPatient = oContext.getObject();
            const oPatientFormModel = this.getView().getModel("patientForm");

            oPatientFormModel.setData({
                mode: "update",
                dialogTitle: "Update Patient",
                patientId: oPatient.ID,
                fullName: oPatient.fullName || "",
                age: oPatient.age || "",
                gender: oPatient.gender || "M",
                phone: oPatient.phone || "",
                email: oPatient.email || "",
                address: oPatient.address || "",
                bloodGroup: oPatient.bloodGroup || "",
                emergencyContact: oPatient.emergencyContact || "",
                isInsured: !!oPatient.isInsured,
                photoPreview: oPatient.photoData || "",
                photoData: oPatient.photoData || ""
            });

            const oDialog = await this._getPatientFormDialog();
            oDialog.open();
        },

        // -------------------------------------------------------
        // Photo Upload Handler
        // -------------------------------------------------------
        onUploadPhotoPress() {
            let oInput = document.getElementById("patientPhotoInput");
            
            if (!oInput) {
                oInput = document.createElement("input");
                oInput.type = "file";
                oInput.id = "patientPhotoInput";
                oInput.accept = "image/*";
                oInput.style.display = "none";
                document.body.appendChild(oInput);
            }

            oInput.onchange = (oEvent) => {
                const oFile = oEvent.target.files[0];
                if (!oFile) return;

                if (oFile.size > 5 * 1024 * 1024) {
                    MessageBox.warning("Image size should be less than 5MB.");
                    return;
                }

                const oReader = new FileReader();
                oReader.onload = (e) => {
                    // Canvas se compress karo
                    const oImg = new Image();
                    oImg.onload = () => {
                        const oCanvas = document.createElement("canvas");
                        
                        // Max 300x300 pixels
                        const iMaxSize = 300;
                        let iWidth = oImg.width;
                        let iHeight = oImg.height;

                        if (iWidth > iHeight) {
                            if (iWidth > iMaxSize) {
                                iHeight = Math.round(iHeight * iMaxSize / iWidth);
                                iWidth = iMaxSize;
                            }
                        } else {
                            if (iHeight > iMaxSize) {
                                iWidth = Math.round(iWidth * iMaxSize / iHeight);
                                iHeight = iMaxSize;
                            }
                        }

                        oCanvas.width = iWidth;
                        oCanvas.height = iHeight;

                        const oCtx = oCanvas.getContext("2d");
                        oCtx.drawImage(oImg, 0, 0, iWidth, iHeight);

                        // 0.7 = 70% quality (size kaafi kam ho jaata hai)
                        const sCompressed = oCanvas.toDataURL("image/jpeg", 0.7);

                        const oModel = this.getView().getModel("patientForm");
                        oModel.setProperty("/photoData", sCompressed);
                        oModel.setProperty("/photoPreview", sCompressed);
                    };
                    oImg.src = e.target.result;
                };
                oReader.readAsDataURL(oFile);
            };

            oInput.value = "";
            oInput.click();
        },

        async onSavePatientPress() {
            const oPatientFormModel = this.getView().getModel("patientForm");
            const oData = oPatientFormModel.getData();
            const oModel = this.getOwnerComponent().getModel();

            if (!oData.fullName || !oData.age || !oData.gender || !oData.phone) {
                MessageBox.warning("Please fill Full Name, Age, Gender and Phone.");
                return;
            }

            try {
                if (oData.mode === "create") {
                    const oListBinding = oModel.bindList("/Patients");

                    const oContext = oListBinding.create({
                        fullName: oData.fullName,
                        age: parseInt(oData.age, 10),
                        gender: oData.gender,
                        phone: oData.phone,
                        email: oData.email,
                        address: oData.address,
                        bloodGroup: oData.bloodGroup,
                        emergencyContact: oData.emergencyContact,
                        isInsured: !!oData.isInsured,
                        photoData: oData.photoData || ""
                    });

                    await oContext.created();
                    MessageToast.show("Patient created successfully.");
                } else {
                    const oContextBinding = oModel.bindContext(`/Patients('${oData.patientId}')`);
                    await oContextBinding.requestObject();

                    const oContext = oContextBinding.getBoundContext();
                    oContext.setProperty("fullName", oData.fullName);
                    oContext.setProperty("age", parseInt(oData.age, 10));
                    oContext.setProperty("gender", oData.gender);
                    oContext.setProperty("phone", oData.phone);
                    oContext.setProperty("email", oData.email);
                    oContext.setProperty("address", oData.address);
                    oContext.setProperty("bloodGroup", oData.bloodGroup);
                    oContext.setProperty("emergencyContact", oData.emergencyContact);
                    oContext.setProperty("isInsured", !!oData.isInsured);
                    oContext.setProperty("photoData", oData.photoData || "");

                    MessageToast.show("Patient updated successfully.");
                }

                const oDialog = await this._getPatientFormDialog();
                oDialog.close();

                this._refreshPatientsList();
                this._loadDashboardCounts();

                this.byId("patientsTable").removeSelections(true);
                this.getView().getModel("view").setProperty("/patientActionsEnabled", false);

            } catch (oError) {
                console.error("Failed to save patient:", oError);
                MessageBox.error("Failed to save patient.");
            }
        },

        async onDeletePatientPress() {
            const oTable = this.byId("patientsTable");
            const oSelectedItem = oTable.getSelectedItem();

            if (!oSelectedItem) {
                MessageBox.warning("Please select a patient first.");
                return;
            }

            const oContext = oSelectedItem.getBindingContext();
            const sPatientName = oContext.getObject().fullName;

            MessageBox.confirm(
                `Do you want to delete patient "${sPatientName}"?`,
                {
                    actions: [MessageBox.Action.OK, MessageBox.Action.CANCEL],
                    emphasizedAction: MessageBox.Action.OK,
                    onClose: async (sAction) => {
                        if (sAction !== MessageBox.Action.OK) {
                            return;
                        }

                        try {
                            await oContext.delete();
                            MessageToast.show("Patient deleted successfully.");

                            this._refreshPatientsList();
                            this._loadDashboardCounts();

                            oTable.removeSelections(true);
                            this.getView().getModel("view").setProperty("/patientActionsEnabled", false);
                        } catch (oError) {
                            console.error("Failed to delete patient:", oError);
                            MessageBox.error("Failed to delete patient.");
                        }
                    }
                }
            );
        },

        async onClosePatientDialog() {
            const oDialog = await this._getPatientFormDialog();
            oDialog.close();
        },

        async _loadDashboardCounts() {
            const oModel = this.getOwnerComponent().getModel();
            const oViewModel = this.getView().getModel("view");

            if (!oModel) {
                return;
            }

            const aPatientContexts = await oModel.bindList("/Patients").requestContexts();
            oViewModel.setProperty("/dashboard/totalPatients", aPatientContexts.length);

            const aDoctorContexts = await oModel.bindList("/Doctors").requestContexts();
            const iAvailableDoctors = aDoctorContexts.filter((oContext) => {
                return oContext.getObject().isAvailable === true;
            }).length;
            oViewModel.setProperty("/dashboard/availableDoctors", iAvailableDoctors);

            const aAppointmentContexts = await oModel.bindList("/Appointments").requestContexts();
            oViewModel.setProperty("/dashboard/totalAppointments", aAppointmentContexts.length);

            const aRoomContexts = await oModel.bindList("/Rooms").requestContexts();
            const iAvailableRooms = aRoomContexts.filter((oContext) => {
                return oContext.getObject().isAvailable === true;
            }).length;
            oViewModel.setProperty("/dashboard/availableRooms", iAvailableRooms);
        },

        async _loadAppointmentsData() {
            const oModel = this.getOwnerComponent().getModel();
            const oAppointmentsModel = this.getView().getModel("appointments");

            try {
                const aAppointmentContexts = await oModel.bindList("/Appointments").requestContexts(0, 200);
                const aPatientContexts = await oModel.bindList("/Patients").requestContexts(0, 200);
                const aDoctorContexts = await oModel.bindList("/Doctors").requestContexts(0, 200);

                const aAppointments = aAppointmentContexts.map((oContext) => oContext.getObject());
                const aPatients = aPatientContexts.map((oContext) => oContext.getObject());
                const aDoctors = aDoctorContexts.map((oContext) => oContext.getObject());

                const mPatients = {};
                const mDoctors = {};

                aPatients.forEach((oPatient) => {
                    mPatients[oPatient.ID] = oPatient.fullName;
                });

                aDoctors.forEach((oDoctor) => {
                    mDoctors[oDoctor.ID] = oDoctor.fullName;
                });

                const aEnrichedAppointments = aAppointments
                    .map((oAppointment) => ({
                        ...oAppointment,
                        patientName: mPatients[oAppointment.patient_ID] || oAppointment.patient_ID,
                        doctorName: mDoctors[oAppointment.doctor_ID] || oAppointment.doctor_ID
                    }))
                    .sort((a, b) => new Date(b.appointmentDateTime) - new Date(a.appointmentDateTime));

                oAppointmentsModel.setProperty("/allAppointments", aEnrichedAppointments);
                oAppointmentsModel.setProperty("/filteredAppointments", aEnrichedAppointments);
            } catch (oError) {
                console.error("Failed to load appointments data:", oError);
            }
        },

        onPatientSearch(oEvent) {
            const sValue = oEvent.getParameter("newValue");
            const oTable = this.byId("patientsTable");
            const oBinding = oTable.getBinding("items");

            if (!oBinding) {
                return;
            }

            if (sValue) {
                oBinding.filter([
                    new Filter("fullName", FilterOperator.Contains, sValue)
                ]);
            } else {
                oBinding.filter([]);
            }
        },

        onPatientPress(oEvent) {
            const oItem = oEvent.getSource();
            const oContext = oItem.getBindingContext();

            if (!oContext) {
                return;
            }

            const sPatientId = oContext.getProperty("ID");

            this.getOwnerComponent().getRouter().navTo("RoutePatientDetail", {
                patientId: sPatientId
            });
        },

        onDoctorSearch(oEvent) {
            const sValue = oEvent.getParameter("newValue");
            const oTable = this.byId("mainDoctorsTable");
            const oBinding = oTable.getBinding("items");

            if (!oBinding) {
                return;
            }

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

        async onDoctorPress(oEvent) {
            const oItem = oEvent.getSource();
            const oContext = oItem.getBindingContext();
            const oViewModel = this.getView().getModel("view");

            if (!oContext) {
                return;
            }

            oViewModel.setProperty("/selectedDoctorId", oContext.getProperty("ID"));

            if (!this._pDoctorDetailDialog) {
                this._pDoctorDetailDialog = Fragment.load({
                    id: this.getView().getId(),
                    name: "hospitalui.view.fragments.DoctorDetailDialog",
                    controller: this
                }).then((oDialog) => {
                    this.getView().addDependent(oDialog);
                    return oDialog;
                });
            }

            const oDialog = await this._pDoctorDetailDialog;
            oDialog.setBindingContext(oContext);
            oDialog.open();
        },

        onCloseDoctorDetailDialog() {
            if (this._pDoctorDetailDialog) {
                this._pDoctorDetailDialog.then((oDialog) => {
                    oDialog.close();
                });
            }
        },

        onOpenDoctorsView() {
            this.getOwnerComponent().getRouter().navTo("RouteDoctors");
        },

        onAppointmentFilterChange() {
            const oAppointmentsModel = this.getView().getModel("appointments");
            const aAllAppointments = oAppointmentsModel.getProperty("/allAppointments") || [];

            const sFromDate = this.byId("appointmentFromDate").getValue();
            const sToDate = this.byId("appointmentToDate").getValue();
            const sStatus = this.byId("appointmentStatusFilter").getSelectedKey();
            const sSearch = this.byId("appointmentSearchField").getValue().trim().toLowerCase();

            let aFiltered = [...aAllAppointments];

            if (sFromDate) {
                const oFrom = new Date(sFromDate + "T00:00:00");
                aFiltered = aFiltered.filter((oItem) => new Date(oItem.appointmentDateTime) >= oFrom);
            }

            if (sToDate) {
                const oTo = new Date(sToDate + "T23:59:59");
                aFiltered = aFiltered.filter((oItem) => new Date(oItem.appointmentDateTime) <= oTo);
            }

            if (sStatus) {
                aFiltered = aFiltered.filter((oItem) => oItem.status === sStatus);
            }

            if (sSearch) {
                aFiltered = aFiltered.filter((oItem) =>
                    (oItem.visitReason || "").toLowerCase().includes(sSearch) ||
                    (oItem.patientName || "").toLowerCase().includes(sSearch) ||
                    (oItem.doctorName || "").toLowerCase().includes(sSearch)
                );
            }

            oAppointmentsModel.setProperty("/filteredAppointments", aFiltered);
        },

        onClearAppointmentFilters() {
            this.byId("appointmentFromDate").setValue("");
            this.byId("appointmentToDate").setValue("");
            this.byId("appointmentStatusFilter").setSelectedKey("");
            this.byId("appointmentSearchField").setValue("");

            const oAppointmentsModel = this.getView().getModel("appointments");
            const aAllAppointments = oAppointmentsModel.getProperty("/allAppointments") || [];
            oAppointmentsModel.setProperty("/filteredAppointments", aAllAppointments);
        },

        async onAppointmentPress(oEvent) {
            const oItem = oEvent.getSource();
            const oContext = oItem.getBindingContext("appointments");

            if (!oContext) {
                return;
            }

            const oAppointmentRow = oContext.getObject();
            const oModel = this.getOwnerComponent().getModel();

            try {
                const oDoctorBinding = oAppointmentRow.doctor_ID
                    ? oModel.bindContext(`/Doctors('${oAppointmentRow.doctor_ID}')`)
                    : null;
                const oPatientBinding = oAppointmentRow.patient_ID
                    ? oModel.bindContext(`/Patients('${oAppointmentRow.patient_ID}')`)
                    : null;

                const oDoctor = oDoctorBinding ? await oDoctorBinding.requestObject() : null;
                const oPatient = oPatientBinding ? await oPatientBinding.requestObject() : null;

                const aTreatmentContexts = await oModel.bindList("/Treatments").requestContexts(0, 200);
                const oTreatment = aTreatmentContexts
                    .map((oCtx) => oCtx.getObject())
                    .find((oItem) => oItem.appointment_ID === oAppointmentRow.ID) || null;

                let aMedicines = [];
                if (oTreatment) {
                    const aMedicineContexts = await oModel.bindList("/Medicines").requestContexts(0, 200);
                    aMedicines = aMedicineContexts
                        .map((oCtx) => oCtx.getObject())
                        .filter((oMedicine) => oMedicine.treatment_ID === oTreatment.ID);
                }

                const oDialogModel = new JSONModel({
                    ...oAppointmentRow,
                    doctor: oDoctor,
                    patient: oPatient,
                    treatment: oTreatment ? {
                        ...oTreatment,
                        medicines: aMedicines
                    } : null
                });

                if (!this._pAppointmentDetailDialog) {
                    this._pAppointmentDetailDialog = Fragment.load({
                        id: this.getView().getId(),
                        name: "hospitalui.view.fragments.AppointmentMainDialog",
                        controller: this
                    }).then((oDialog) => {
                        this.getView().addDependent(oDialog);
                        return oDialog;
                    });
                }

                const oDialog = await this._pAppointmentDetailDialog;
                oDialog.setModel(oDialogModel, "appointmentMain");

                const bHasTreatment = !!(oTreatment && oTreatment.ID);
                const oTreatmentPanel = sap.ui.core.Fragment.byId(this.getView().getId(), "mainAppointmentTreatmentPanel");
                const oMedicinesPanel = sap.ui.core.Fragment.byId(this.getView().getId(), "mainAppointmentMedicinesPanel");
                const oNoTreatmentStrip = sap.ui.core.Fragment.byId(this.getView().getId(), "mainAppointmentNoTreatmentStrip");

                if (oTreatmentPanel) {
                    oTreatmentPanel.setVisible(bHasTreatment);
                }

                if (oMedicinesPanel) {
                    oMedicinesPanel.setVisible(bHasTreatment);
                }

                if (oNoTreatmentStrip) {
                    oNoTreatmentStrip.setVisible(!bHasTreatment);
                }

                oDialog.open();
            } catch (oError) {
                console.error("Failed to open appointment dialog:", oError);
            }
        },

        onCloseAppointmentMainDialog() {
            if (this._pAppointmentDetailDialog) {
                this._pAppointmentDetailDialog.then((oDialog) => {
                    oDialog.close();
                });
            }
        },

        onRoomSearch(oEvent) {
            const sValue = oEvent.getParameter("newValue");
            const oTable = this.byId("mainRoomsTable");
            const oBinding = oTable.getBinding("items");

            if (!oBinding) {
                return;
            }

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

        async onRoomPress(oEvent) {
            const oItem = oEvent.getSource();
            const oContext = oItem.getBindingContext();

            if (!oContext) {
                return;
            }

            if (!this._pRoomDetailDialog) {
                this._pRoomDetailDialog = Fragment.load({
                    id: this.getView().getId(),
                    name: "hospitalui.view.fragments.RoomDetailDialog",
                    controller: this
                }).then((oDialog) => {
                    this.getView().addDependent(oDialog);
                    return oDialog;
                });
            }

            const oDialog = await this._pRoomDetailDialog;
            oDialog.setBindingContext(oContext);
            oDialog.open();
        },

        onCloseRoomDetailDialog() {
            if (this._pRoomDetailDialog) {
                this._pRoomDetailDialog.then((oDialog) => {
                    oDialog.close();
                });
            }
        },

        onOpenRoomsView() {
            this.getOwnerComponent().getRouter().navTo("RouteRooms");
        },

        _refreshPatientsList() {
            const oTable = this.byId("patientsTable");
            const oBinding = oTable && oTable.getBinding("items");

            if (oBinding) {
                oBinding.refresh();
            }
        },

        onExit() {
            if (this._pDoctorDetailDialog) {
                this._pDoctorDetailDialog.then((oDialog) => {
                    oDialog.destroy();
                });
                this._pDoctorDetailDialog = null;
            }

            if (this._pPatientFormDialog) {
                this._pPatientFormDialog.then((oDialog) => {
                    oDialog.destroy();
                });
                this._pPatientFormDialog = null;
            }

            if (this._pAppointmentDetailDialog) {
                this._pAppointmentDetailDialog.then((oDialog) => {
                    oDialog.destroy();
                });
                this._pAppointmentDetailDialog = null;
            }

            if (this._pRoomDetailDialog) {
                this._pRoomDetailDialog.then((oDialog) => {
                    oDialog.destroy();
                });
                this._pRoomDetailDialog = null;
            }
        }
    });
});
