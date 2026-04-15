using { hr.hospital as db } from '../db/schema';

service HospitalService @(requires: 'authenticated-user') {

    entity Patients @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: 'ZAdmin' }
    ]) as projection on db.Patients;

    entity Doctors @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: 'ZAdmin' }
    ]) as projection on db.Doctors;

    entity Appointments @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: 'ZAdmin' }
    ]) as projection on db.Appointments;

    entity Treatments @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: 'ZAdmin' }
    ]) as projection on db.Treatments;

    entity Medicines @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: 'ZAdmin' }
    ]) as projection on db.Medicines;

    entity Rooms @(restrict: [
        { grant: 'READ', to: 'ZAdmin' },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: 'ZAdmin' }
    ]) as projection on db.Rooms;

    entity Admissions @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: 'ZAdmin' }
    ]) as projection on db.Admissions;

    entity Bills @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: 'ZAdmin' }
    ]) as projection on db.Bills;
}