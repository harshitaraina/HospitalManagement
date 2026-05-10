using {
    cuid,
    managed
} from '@sap/cds/common';

namespace hr.hospital;

type Gender : String enum {
    female = 'F';
    male   = 'M';
};

type Priority : String enum {
    High   = 'H';
    Medium = 'M';
    Low    = 'L';
};

type AppointmentStatus : String enum {
    Booked    = 'B';
    Completed = 'C';
    Cancelled = 'X';
};

type SeverityLevel : String enum {
    Mild     = 'Mild';
    Moderate = 'Moderate';
    Severe   = 'Severe';
};

type RoomType : String enum {
    General = 'G';
    Private = 'P';
    ICU     = 'I';
};

type AdmissionStatus : String enum {
    Admitted   = 'A';
    Discharged = 'D';
};

type PaymentStatus : String enum {
    Pending = 'Pending';
    Paid    = 'Paid';
    Partial = 'Partial';
};

entity Patients : cuid, managed {
    fullName          : String(100);
    age               : Integer;
    gender            : Gender;
    phone             : String(15);
    email             : String(100);
    address           : LargeString;
    bloodGroup        : String(5);
    emergencyContact  : String(15);
    isInsured         : Boolean;
    photoFileName     : String(100);
    photoData         : LargeString;  // base64 image string
    appointments      : Association to many Appointments
                         on appointments.patient = $self;
    admissions        : Association to many Admissions
                         on admissions.patient = $self;
}

entity Doctors : cuid, managed {
    fullName          : String(100);
    specialization    : String(100);
    experienceYears   : Integer;
    consultationFee   : Decimal(10,2);
    isAvailable       : Boolean;
    email             : String(100);
    phone             : String(15);
    appointments      : Association to many Appointments
                         on appointments.doctor = $self;
}

entity Appointments : cuid, managed {
    appointmentDateTime : DateTime;
    visitReason         : String(200);
    status              : AppointmentStatus;
    priority            : Priority;
    symptoms            : LargeString;
    patient             : Association to one Patients;
    doctor              : Association to one Doctors;
    treatment           : Association to one Treatments
                           on treatment.appointment = $self;
}

entity Treatments : cuid, managed {
    treatmentDate       : Date;
    diagnosis           : String(200);
    severityLevel       : SeverityLevel;
    doctorNotes         : LargeString;
    followUpRequired    : Boolean;
    followUpDate        : Date;
    appointment         : Association to one Appointments;
    medicines           : Composition of many Medicines
                           on medicines.treatment = $self;
    bill                : Association to one Bills
                           on bill.treatment = $self;
}

entity Medicines : cuid, managed {
    medicineName        : String(100);
    dosage              : String(50);
    quantity            : Integer;
    durationDays        : Integer;
    pricePerUnit        : Decimal(10,2);
    instructions        : LargeString;
    isAntibiotic        : Boolean;
    treatment           : Association to one Treatments;
}

entity Rooms : cuid, managed {
    roomNumber          : String(20);
    roomType            : RoomType;
    floorNumber         : Integer;
    dailyCharge         : Decimal(10,2);
    isAvailable         : Boolean;
    wardName            : String(50);
    admissions          : Association to many Admissions
                           on admissions.room = $self;
}

entity Admissions : cuid, managed {
    admitDate           : Date;
    dischargeDate       : Date;
    admissionReason     : String(200);
    status              : AdmissionStatus;
    advanceAmount       : Decimal(10,2);
    patient             : Association to one Patients;
    room                : Association to one Rooms;
}

entity Bills : cuid, managed {
    billDate            : Date;
    consultationCharge  : Decimal(10,2);
    medicineCharge      : Decimal(10,2);
    roomCharge          : Decimal(10,2);
    otherCharge         : Decimal(10,2);
    totalAmount         : Decimal(10,2);
    paymentStatus       : PaymentStatus;
    paymentDate         : Date;
    remarks             : LargeString;
    treatment           : Association to one Treatments;
}
