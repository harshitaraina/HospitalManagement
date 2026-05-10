using { hr.hospital as db } from '../db/schema';

service HospitalService @(requires: 'authenticated-user') {

    function getUserInfo() returns {
        isAdmin : Boolean;
        isUser  : Boolean;
    };
    entity Patients @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: ['ZAdmin'] }
    ]) as projection on db.Patients;

    entity Doctors @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: ['ZAdmin'] }
    ]) as projection on db.Doctors;

    entity Appointments @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: ['ZAdmin'] }
    ]) as projection on db.Appointments;

    entity Treatments @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: ['ZAdmin'] }
    ]) as projection on db.Treatments;

    entity Medicines @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: ['ZAdmin'] }
    ]) as projection on db.Medicines;

    entity Rooms @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: ['ZAdmin'] }
    ]) as projection on db.Rooms;

    entity Admissions @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: ['ZAdmin'] }
    ]) as projection on db.Admissions;

    entity Bills @(restrict: [
        { grant: 'READ', to: ['ZAdmin', 'ZUser'] },
        { grant: ['CREATE', 'UPDATE', 'DELETE'], to: ['ZAdmin'] }
    ]) as projection on db.Bills;
}



// service HospitalService{
//     function getUserInfo() returns {
//         isAdmin : Boolean;
//         isUser  : Boolean;
//     };
//     entity Patients as projection on db.Patients;
//     entity Doctors as projection on db.Doctors;
//     entity Appointments as projection on db.Appointments;
//     entity Treatments as projection on db.Treatments;
//     entity Medicines as projection on db.Medicines;
//     entity Rooms as projection on db.Rooms;
//     entity Admissions as projection on db.Admissions;
//     entity Bills as projection on db.Bills;
// }