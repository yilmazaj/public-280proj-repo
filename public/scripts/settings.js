document.write('\
    <div id="mySidenav" class="sidenav">\
        <div class="my-col">\
            <div id="playerCard" class="my-row bMargin" style="width:90%">\
                <img id="settingsIcon">\
                <div id="accountName" style="color:white"></div>\
            </div>\
            <div id="editName" class="my-col" style="width:100%; display:none">\
                <div style="width:100%;" class="text-center"><input id="newNameInput" type="text" class="pageButton" placeholder="New Name"></div>\
                <button id="newNameSubmit" type="button" class="btn teal pageButton">SUBMIT</button>\
                <button id="newNameCancel" type="button" class="btn red pageButton">CANCEL</button>\
            </div>\
            <hr style="background-color:rgba(255, 255, 255, 0.7); width:100%;">\
            <button id="changeUsername" type="button" class="btn teal pageButton">CHANGE USERNAME</button>\
            <button id="changeIcon" type="button" class="btn teal pageButton">CHANGE ICON</button>\
            <input id="inputFile" type="file" hidden>\
            <hr style="background-color:rgba(255, 255, 255, 0.7); width:100%;">\
            <button type="button" class="btn pageButton grey" onclick="self.fbAuthManager.signOut();">LOGOUT</button>\
        </div>\
    </div>\
    ');