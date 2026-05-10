const cds = require("@sap/cds");

module.exports = cds.service.impl(function () {
    this.on("getUserInfo", (req) => {
        console.log(req.user);
        console.log("Admin:",req.user.is("ZAdmin"));
        console.log("User:",req.user.is("ZUser"));

        return {
            isAdmin: req.user.is("ZAdmin"),
            isUser: req.user.is("ZUser")
        };
    });
});