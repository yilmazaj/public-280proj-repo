self = self || {};

self.settingsOpen = false;
self.defaultIconURL = "https://firebasestorage.googleapis.com/v0/b/map-creator-project.appspot.com/o/defaultIcon.jpg?alt=media&token=6b9fdd83-d077-4f7a-8d05-94768a6509cd"

self.FB_COLLECTION_USER = "Users";
self.FB_KEY_USERNAME = "name";
self.FB_KEY_EMAIL = "email";
self.FB_KEY_ICON = "icon";
self.FB_KEY_ICON_SAVEDAS = "iconSavedAs";


self.FB_COLLECTION_MAP = "Maps";
self.FB_KEY_MAP_URL = "url";
self.FB_KEY_MAP_AUTHOR = "author";
self.FB_KEY_WIDTH = "width";
self.FB_KEY_LENGTH = "length";
self.FB_KEY_MAP_NAME = "name";
self.FB_KEY_MAP_SAVEDAS = "savedAs";

self.FB_COLLECTION_CAMPAIGN = "Campaigns";
self.FB_KEY_CAMPAIGN_DM = "dm";
self.FB_KEY_CAMPAIGN_PLAYER = "player";
self.FB_KEY_CAMPAIGN_NAME = "name";
self.FB_KEY_CAMPAIGN_DESCRIPTION = "description";
self.FB_KEY_JOINED = "joinDate";
self.FB_KEY_CAMPAIGN_MAP_NAME = "mapName";

self.FB_KEY_USER_ID = "id";

self.fbUserManager = null;
self.fbAuthManager = null;
self.fbCampaignsManager = null;
self.fbCampaignManager = null;
self.fbMapsManager = null;
self.fbMapManager = null;

///////////////////////////////////////////////////// FREE FUNCTIONS

self.toggleSettings = function () {
    if (settingsOpen == true) {
        document.getElementById("mySidenav").style.width = "0px";
        settingsOpen = false;
    } else {
        document.getElementById("mySidenav").style.width = "300px";
        settingsOpen = true;
    }
}

document.querySelector("#navSettingsText")?.addEventListener("click", (event) => {
    self.toggleSettings();
});

document.querySelector("#navExtSettingsIcon")?.addEventListener("click", (event) => {
    self.toggleSettings();
});

self.checkForRedirects = function () {
    if (document.querySelector("#loginPage") && self.fbAuthManager.isSignedIn) {
        window.location.href = "/pages/homepage.html";
        return;
    }

    if (!(document.querySelector("#loginPage") || document.querySelector("#createAccountPage")) && !self.fbAuthManager.isSignedIn) {
        window.location.href = "/";
        return;
    }
}

self.initializePage = function() {
    const urlParams = new URLSearchParams(window.location.search); 

    if (document.querySelector("#loginPage")) {
        new self.LoginPageController();
    }

    if (document.querySelector("#createAccountPage")) {
        new self.CreateAccountPageController();
    }

    if (!self.fbAuthManager.isSignedIn) {
        return;
    }

    if(!(document.querySelector("#loginPage")) && !(document.querySelector("#createAccountPage"))){
        // SettingsBarController has self.fbUserManager.beginListening in it
        // This is to avoid a weird race condition. 
        new self.SettingsBarController();
    }

    if(document.querySelector("#homePage")){
        self.fbMapsManager = new self.FbMapsManager();
        self.fbCampaignsManager = new self.FbCampaignsManager();
        new self.HomePageController();
    }

    if(document.querySelector("#createMapPage")){
        const docId = urlParams.get("docId");
        const editingMode = urlParams.get("editingMode");
        self.fbMapsManager = new self.FbMapsManager();
        new self.CreateMapPageController(docId, editingMode);
    }

    if(document.querySelector("#editMapNamePage")){
        const docId = urlParams.get("docId");
        const editingMode = urlParams.get("editingMode");
        new self.EditMapNamePageController(docId, editingMode);
    }

    if(document.querySelector("#viewMapPage")){
        const docId = urlParams.get("docId");
        new self.ViewMapPageController(docId);
    }

    if(document.querySelector("#createCampaignPage")){
        self.fbCampaignsManager = new self.FbCampaignsManager();
        new self.CreateCampaignPageController();
    }

    if(document.querySelector("#campaignPage")){
        const docId = urlParams.get("docId");
        new self.CampaignPageController(docId);
    }

    if(document.querySelector("#joinCampaignPage")){
        self.fbCampaignsManager = new self.FbCampaignsManager();
        new self.JoinCampaignPageController();
    }

    if(document.querySelector("#editCampaignDMPage")){
        const docId = urlParams.get("docId");
        self.fbCampaignManager = new self.FbCampaignManager(docId);
        self.fbPlayersManager = new self.FbPlayersManager(docId);
        new self.EditCampaignDMPageController(docId);
    }

    if(document.querySelector("#editCampaignPlayerPage")){
        const docId = urlParams.get("docId");
        self.fbCampaignManager = new self.FbCampaignManager(docId);
        self.fbPlayersManager = new self.FbPlayersManager(docId);
        new self.EditCampaignPlayerPageController(docId);
    }

    if(document.querySelector("#selectMapPage")){
        const docId = urlParams.get("docId");
        self.fbMapsManager = new self.FbMapsManager();
        self.fbCampaignManager = new self.FbCampaignManager(docId);
        new self.SelectMapPageController(docId);
    }

    if(document.querySelector("#roomPage")){
        const docId = urlParams.get("docId");
        self.fbCampaignManager = new self.FbCampaignManager(docId);
        new self.RoomPageController(docId);
    }
}

function htmlToElement(html) {
    var template = document.createElement('template');
    html = html.trim();
    template.innerHTML = html;
    return template.content.firstChild;
}

///////////////////////////////////////////////////// USER MANAGER

self.FbUserManager = class {
    constructor() {
        this._collectionRef = firebase.firestore().collection(self.FB_COLLECTION_USER);
        this._document = null;
    }

    addNewUser(uid, email, name) {
        const userRef = this._collectionRef.doc(uid);
        return userRef.set({
            [self.FB_KEY_USERNAME]: name,
            [self.FB_KEY_EMAIL]: email,
            [self.FB_KEY_ICON]: self.defaultIconURL,
            [self.FB_KEY_ICON_SAVEDAS]: "",
        }).then(() => {
            console.log("Document write success");
            return true;
        }).catch((error) => {
            console.log("Error writing document", error);
        });
    }

    beginListening(changeListener) {
        const userRef = this._collectionRef.doc(self.fbAuthManager.uid);
        this._unsubscribe = userRef.onSnapshot((doc) => {
            if (doc.exists) {
                this._document = doc;
                changeListener();
            } else {
                console.log("No user document");
            }
        });
    }

    stopListening() {
        this._unsubscribe();
    }

    updateUsername(name) {
        const userRef = this._collectionRef.doc(self.fbAuthManager.uid);
        return userRef.update({
            [self.FB_KEY_USERNAME]: name
        }).then(() => {
            console.log("Name updated");
        }).catch((error) => {
            console.log("Name updating error: ", error);
        });
    }

    updateIcon(url, savedAs) {
        const userRef = this._collectionRef.doc(self.fbAuthManager.uid);
        const oldIconStorage = this._document.get(self.FB_KEY_ICON_SAVEDAS);
        return userRef.update({
            [self.FB_KEY_ICON]: url,
            [self.FB_KEY_ICON_SAVEDAS]: savedAs
        }).then(() => {
            if (oldIconStorage != "") {
                console.log("deleting old icon");
                firebase.storage().ref().child(oldIconStorage).delete();
            }
            console.log("Icon updated");
        }).catch((error) => {
            console.log("Icon updating error: ", error);
        });
    }

    getDMIcon(dmId) {
       return this._collectionRef.doc(dmId).get().then(doc => doc.get(self.FB_KEY_ICON));
    }

    get username() {
        return this._document.get(self.FB_KEY_USERNAME);
    }

    get icon(){
        return this._document.get(self.FB_KEY_ICON);
    }
}

///////////////////////////////////////////////////// LOGIN PAGE

self.LoginPageController = class {
    constructor() {
        // Login Button Listener 
        document.querySelector("#signInButton").onclick = (event) => {
            document.querySelector("#badEmail").style.display = "none";
            document.querySelector("#wrongPassword").style.display = "none";
            self.fbAuthManager.signIn();
        }
    }
}

self.FbAuthManager = class {
    constructor() {
        this._user = null;
    }

    beginListening(changeListener) {
        return firebase.auth().onAuthStateChanged((user) => {
            this._user = user;
            changeListener();
        });
    }

    signIn() {
        firebase.auth().signInWithEmailAndPassword(emailInput.value, passwordInput.value)
        .catch(function (error) {
            var errorCode = error.code;
            var errorMessage = error.message;
            console.log("Existing account login error ", errorCode, errorMessage);
            if (error.code == "auth/user-not-found") {
                document.querySelector("#badEmail").style.display = "block";
            } else if (error.code == "auth/wrong-password") {
                document.querySelector("#wrongPassword").style.display = "block";
            }
        });
    }

    signOut() {
        firebase.auth().signOut().catch((error) => {
            console.log("Sign out error");
        })
    }

    get isSignedIn() {
        return this._user != null;
    }

    get uid() {
        return this._user?.uid;
    }
}

///////////////////////////////////////////////////// CREATE ACCOUNT PAGE

self.CreateAccountPageController = class {
    constructor() {
        // Create Account Button Listener
        document.querySelector("#createAccountButton").onclick = (event) => {

            document.querySelector("#noUsername").style.display = "none";
            document.querySelector("#passwordTooShort").style.display = "none";
            document.querySelector("#passwordsMismatch").style.display = "none";
            document.querySelector("#emailInUse").style.display = "none";
            document.querySelector("#emailInvalid").style.display = "none";

            if (usernameInput.value == "") {
                document.querySelector("#noUsername").style.display = "block";

            } else if (passwordInput.value == confirmPasswordInput.value) {
                firebase.auth().createUserWithEmailAndPassword(emailInput.value, passwordInput.value)
                    .then(function (param) {
                        return self.fbUserManager.addNewUser(param.user.uid, emailInput.value, usernameInput.value);
                    })
                    .then(function (param){
                        window.location.href = "/";
                        return;
                    })
                    .catch(function (error) {
                        var errorCode = error.code;
                        var errorMessage = error.message;
                        console.log("Create account error ", errorCode, errorMessage);
                        if (error.code == "auth/email-already-in-use") {
                            document.querySelector("#emailInUse").style.display = "block";
                        } else if (error.code == "auth/invalid-email") {
                            document.querySelector("#emailInvalid").style.display = "block";
                        } else if (error.code == "auth/weak-password") {
                            document.querySelector("#passwordTooShort").style.display = "block";
                        }
                    });

            } else {
                document.querySelector("#passwordsMismatch").style.display = "block";
            }
        }
    }
}

///////////////////////////////////////////////////// CAMPAIGN PAGE

self.CampaignPageController = class {
    constructor(docId) {
        this._docId = docId;

        self.fbCampaignManager = new self.FbCampaignManager(docId);
        self.fbCampaignManager.beginListening(this.updateView.bind(this));

        self.fbPlayersManager = new self.FbPlayersManager(docId);
        self.fbPlayersManager.beginListening(this.updatePlayers.bind(this));

        // Delete Campaign Button Listener
        document.querySelector("#confirmDelete").onclick = (event) => {
            self.fbCampaignManager.delete()
            .then(() => {
                window.location.href = "/pages/homepage.html";
                return;
            });
        }

        // Leave Campaign Button Listener
        document.querySelector("#confirmLeave").onclick = (event) => {
            self.fbCampaignManager.removePlayer(self.fbAuthManager.uid)
            .then(() => {
                window.location.href = "/pages/homepage.html";
                return;
            });
        }
    }

    updateView(){
        // Checking if user is a DM or Player
        if(self.fbAuthManager.uid == self.fbCampaignManager.dmId){
            // Make Delete Button Viewable
            document.querySelector("#deleteCampaign").style.display = "block";

            // Edit Appearance Button Listener
            document.querySelector("#editCampaignAppearance").onclick = (event) => {
                window.location.href = "/pages/editcampaignpageDM.html?docId=" + this._docId;
                return;
            }

            // Enter Room Button Listener
            document.querySelector("#enterRoomButton").onclick = (event) => {
                window.location.href = "/pages/selectmappage.html?docId=" + this._docId;
                return;
            }

        } else {
            // Make Leave Button Viewable
            document.querySelector("#leaveCampaign").style.display = "block";

            // Edit Appearance Button Listener
            document.querySelector("#editCampaignAppearance").onclick = (event) => {
                window.location.href = "/pages/editcampaignpagePlayer.html?docId=" + this._docId;
                return;
            }

            // Enter Room Button Listener
            document.querySelector("#enterRoomButton").onclick = (event) => {
                window.location.href = "/pages/room.html?docId=" + this._docId;
                return;
            }
        }

        document.querySelector("#campaignName").innerHTML = self.fbCampaignManager.name;
        document.querySelector("#joinCode").innerHTML = "Join Code: " + self.fbCampaignManager.id;
        document.querySelector("#campaignDescription").innerHTML = self.fbCampaignManager.description;
    }

    updatePlayers(){
        // DM Update
        const newDMList = htmlToElement('<div id="DMList" style="width:100%"></div>');

        self.fbPlayersManager.getPlayerAtIndex(0)
        .then((DM) => {
            const newDMCard = this._createPlayerCard(DM);
            newDMList.appendChild(newDMCard);
        });

        const oldDMList = document.querySelector("#DMList");
        oldDMList.removeAttribute("id");
        oldDMList.hidden = true;

        oldDMList.parentElement.insertBefore(newDMList, oldDMList.nextSibling);

        // Players Updates
        const newPlayerList = htmlToElement('<div id="playerList" style="width:100%"></div>');

		for(let i = 1; i < self.fbPlayersManager.length; i++){
            self.fbPlayersManager.getPlayerAtIndex(i)
            .then((player) => {
                const newPlayerCard = this._createPlayerCard(player);
                newPlayerList.appendChild(newPlayerCard);
            });
		}

		const oldPlayerList = document.querySelector("#playerList");
		oldPlayerList.removeAttribute("id");
		oldPlayerList.hidden = true;

        oldPlayerList.parentElement.insertBefore(newPlayerList, oldPlayerList.nextSibling);
        
    }

    _createPlayerCard(player){
        console.log(player);
        return htmlToElement(`
        <div id="playerCard" class="my-row bMargin">
            <img src="${player.icon}">
            <div>${player.name}</div>
        </div>`);
    }
}

self.FbCampaignsManager = class {
    constructor(){
        this._documentSnapshots = [];
        this._unsubscribe = null;
        this._ref = firebase.firestore().collection(self.FB_COLLECTION_CAMPAIGN);
    }    

    beginListening(changeListener) {
        let query = firebase.firestore().collectionGroup(self.FB_KEY_CAMPAIGN_PLAYER)
        .where(self.FB_KEY_USER_ID, "==", self.fbAuthManager.uid)
        if (this._uid) {
            query = query.orderBy(self.FB_KEY_CAMPAIGN_NAME, "desc");
        }
        this._unsubscribe = query
            .onSnapshot((querySnapshot) => {
                this._documentSnapshots = [];
                for(let i = 0; i < querySnapshot.docs.length; i++){
                    let doc = querySnapshot.docs[i];
                    // doc is the document inside the player sub-collection
                    // top = Campaigns colRef => Campaign docRef => Players colRef => Player docRef = bottom
                    // We start at the bottom and call up the parent tree to the campaign docRef 
                    // to grab the campaign snapshot doc
                    doc.ref.parent.parent.onSnapshot(campDoc => {
                        this._documentSnapshots.push(campDoc);
                        if(i == querySnapshot.docs.length - 1){
                            changeListener();
                        }
                    });
                }
            });
    }

    stopListening() {
        this._unsubscribe();
    }

    createCampaign(name, desc){
		return this._ref.add({
			[self.FB_KEY_CAMPAIGN_DM]: self.fbAuthManager.uid,
            [self.FB_KEY_CAMPAIGN_NAME]: name,
            [self.FB_KEY_CAMPAIGN_DESCRIPTION]: desc,
            [self.FB_KEY_MAP_URL]: "",
            [self.FB_KEY_CAMPAIGN_MAP_NAME]: "",
        })
        .then((docref) => {
            const players = docref.collection(FB_KEY_CAMPAIGN_PLAYER);
            players.add({
                [self.FB_KEY_USER_ID]: self.fbAuthManager.uid,
                [self.FB_KEY_ICON]: "",
                [self.FB_KEY_ICON_SAVEDAS]: "",
                [self.FB_KEY_USERNAME]: self.fbUserManager.username,
                [self.FB_KEY_JOINED]: Date.now(),
            });
            return docref.id;
        })
    }

    async getCampaignAtIndex(index){
        const docSnapshot = this._documentSnapshots[index];
        const dmId = docSnapshot.get(self.FB_KEY_CAMPAIGN_DM);
        const dmIcon = await firebase.firestore().collection(FB_COLLECTION_USER).doc(dmId).get()
        .then((dm) => {
            return dm.get(self.FB_KEY_ICON);
        });
        const campaign = new self.SingleCampaign(
            docSnapshot.id,
            docSnapshot.get(self.FB_KEY_CAMPAIGN_NAME),
            dmIcon,
        );
        return campaign;
    }

    addPlayer(joinCode){
        const campaignRef = this._ref.doc(joinCode);
        console.log(campaignRef);
        return campaignRef.get()
        .then((campaignDoc) => {
            if(campaignDoc.exists){
                let query = campaignRef.collection(self.FB_KEY_CAMPAIGN_PLAYER).where(self.FB_KEY_USER_ID, "==", self.fbAuthManager.uid);
                return query.get()
                .then((querySnapshot) => {
                    if(querySnapshot.docs.length == 0){
                        return campaignRef.collection(FB_KEY_CAMPAIGN_PLAYER).add({
                            [self.FB_KEY_USER_ID]: self.fbAuthManager.uid,
                            [self.FB_KEY_ICON]: "",
                            [self.FB_KEY_ICON_SAVEDAS]: "",
                            [self.FB_KEY_USERNAME]: self.fbUserManager.username,
                            [self.FB_KEY_JOINED]: Date.now(),
                        });
                    } else {
                        return 1;
                    }
                });
            } else {
                return 0;
            }
        })
    }

    get length(){
        return this._documentSnapshots.length;
    }
}

self.FbCampaignManager = class {
    constructor(id) {
        this._ref = firebase.firestore().collection(self.FB_COLLECTION_CAMPAIGN).doc(id);
		this._documentSnapshot = {};
		this._unsubscribe = null;
        this._id = id;
		console.log(`Listening to ${this._ref.path}`);
    }

    beginListening(changeListener){
		this._ref.onSnapshot((doc) => {
			if(doc.exists){
				console.log("Doc data: ", doc.data());
				this._documentSnapshot = doc;
				changeListener();
			} else {
				console.log("No such document");
			}
		});
	}

	stopListening(){
		this._unsubscribe();
	}

	delete(){
        return this._ref.delete();
    }

    removePlayer(playerId){
        // Get player matching this player ID from players collection within a given campaign
        const player = this._ref.collection(self.FB_KEY_CAMPAIGN_PLAYER).where(self.FB_KEY_USER_ID, "==", playerId);

        return player.get()
        .then((docSnapshots) => {
            return this._ref.collection(self.FB_KEY_CAMPAIGN_PLAYER).doc(docSnapshots.docs[0].id).delete();
        });
    }

    updateInformation(newName, newDesc){
        return this._ref.update({
            [self.FB_KEY_CAMPAIGN_NAME]: newName,
            [self.FB_KEY_CAMPAIGN_DESCRIPTION]: newDesc,
        })
        .then(() => {
            console.log("Document was successfully updated.");
        }).catch(function (error) {
            console.log("Error updating document: ", error);
        });
    }

    updateMap(newMapURL, newMapName){
        return this._ref.update({
            [self.FB_KEY_MAP_URL]: newMapURL,
            [self.FB_KEY_CAMPAIGN_MAP_NAME]: newMapName,
        })
        .then(() => {
            console.log("Document was successfully updated.");
        }).catch(function (error) {
            console.log("Error updating document: ", error);
        });
    }

    get id(){
        return this._id;
    }

    get name(){
        return this._documentSnapshot.get(self.FB_KEY_CAMPAIGN_NAME);
    }

    get description(){
        return this._documentSnapshot.get(self.FB_KEY_CAMPAIGN_DESCRIPTION);
    }

    get dmId(){
        return this._documentSnapshot.get(self.FB_KEY_CAMPAIGN_DM);
    }

    get curMap(){
        return this._documentSnapshot.get(self.FB_KEY_MAP_URL);
    }
     
    get mapName(){
        return this._documentSnapshot.get(self.FB_KEY_CAMPAIGN_MAP_NAME);
    }
}

self.FbPlayersManager = class {
    constructor(id) {
        this._ref = firebase.firestore().collection(self.FB_COLLECTION_CAMPAIGN).doc(id).collection(self.FB_KEY_CAMPAIGN_PLAYER);
		this._documentSnapshots = {};
		this._unsubscribe = null;
        this._id = id;
    }

    beginListening(changeListener) {
        this._unsubscribe =  this._ref.orderBy(self.FB_KEY_JOINED, "asc")
            .onSnapshot((querySnapshot) => {
                this._documentSnapshots = querySnapshot.docs;
                changeListener();
            });
    }

	stopListening(){
		this._unsubscribe();
    }

    async getPlayerAtIndex(index){
        const docSnapshot = this._documentSnapshots[index];
        let icon = docSnapshot.get(self.FB_KEY_ICON);
        const userID = docSnapshot.get(self.FB_KEY_USER_ID);

        if(icon == ""){
            icon = await firebase.firestore().collection(FB_COLLECTION_USER).doc(userID).get()
            .then((param) => {
                return param.get(self.FB_KEY_ICON);
            });
        }

        const player = new self.SinglePlayer(
           userID,
           docSnapshot.get(self.FB_KEY_USERNAME),
           icon,
        );
        return player;
    }

    updateName(newName){
        // Get player matching this player ID from players collection within a given campaign
        const player = this._ref.where(self.FB_KEY_USER_ID, "==", self.fbAuthManager.uid);

        return player.get()
        .then((docSnapshots) => {
            return this._ref.doc(docSnapshots.docs[0].id).update({
                [self.FB_KEY_USERNAME]: newName,
            })
            .then(() => {
                console.log("Document was successfully updated.");
            }).catch(function (error) {
                console.log("Error updating document: ", error);
            });
        });
    }

    updateIcon(newIcon, savedAs) {
        // Get player matching this player ID from players collection within a given campaign
        const player = this._ref.where(self.FB_KEY_USER_ID, "==", self.fbAuthManager.uid);

        return player.get()
        .then((docSnapshots) => {
            return this._ref.doc(docSnapshots.docs[0].id).get()
            
        })
        .then((playerRef) => {
            const oldIconStorage = playerRef.get(self.FB_KEY_ICON_SAVEDAS);
            return playerRef.ref.update({
                [self.FB_KEY_ICON]: newIcon,
                [self.FB_KEY_ICON_SAVEDAS]: savedAs,
            })
            .then(() => {
                if (oldIconStorage != "") {
                    console.log("deleting old icon");
                    firebase.storage().ref().child(oldIconStorage).delete();
                }
                console.log("Icon updated");
            }).catch((error) => {
                console.log("Icon updating error: ", error);
            });
        });
    }

    get length(){
        return this._documentSnapshots.length;
    }

    get name(){
        const player = this._ref.where(self.FB_KEY_USER_ID, "==", self.fbAuthManager.uid);

        return player.get()
        .then((docSnapshots) => {
            return this._ref.doc(docSnapshots.docs[0].id).get();
        })
        .then((doc) => {
            return doc.get(self.FB_KEY_USERNAME);
        })
    }

}

self.SinglePlayer = class {
    constructor(id, name, icon){
        this.id = id;
        this.name = name;
        this.icon = icon;
    }
}

self.SingleCampaign = class {
    constructor(docid, name, photo){
        this.docid = docid;
        this.name = name;
        this.photo = photo;
    }
}

///////////////////////////////////////////////////// CREATE CAMPAIGN PAGE

self.CreateCampaignPageController = class {
    constructor() {
        // Cancel Button Listener
        document.querySelector("#cancelButton").onclick = (event) => {
            window.location.href = "/pages/homepage.html";
            return;
        }

        // Save Button Listener
        document.querySelector("#saveButton").onclick = (event) => {
            const campaignName = document.querySelector("#inputCampaignName").value;
            const campaignDesc = document.querySelector("#inputCampaignDesc").value;

            self.fbCampaignsManager.createCampaign(campaignName, campaignDesc)
            .then (() => {
                window.location.href = "/pages/homepage.html";
                return;
            });
        }
    }
}

///////////////////////////////////////////////////// JOIN CAMPAIGN PAGE

self.JoinCampaignPageController = class {
    constructor() {
        // Join Campaign Button Listener
        document.querySelector("#joinExistingButton").onclick = (event) => {
            document.querySelector("#wrongCode").style.display = "none";
            document.querySelector("#alreadyJoined").style.display = "none";
            const code = document.querySelector("#joinCodeInput").value;
            self.fbCampaignsManager.addPlayer(code)
            .then((returnVal) => {
                console.log(returnVal);
                if(returnVal == 0){
                    document.querySelector("#wrongCode").style.display = "block";
                } else if(returnVal == 1) {
                    document.querySelector("#alreadyJoined").style.display = "block";
                } else {
                    window.location.href = "/pages/homepage.html";
                    return;
                }
            })
        }
    }
}

///////////////////////////////////////////////////// EDIT CAMPAIGN PAGE DM / PLAYER 

self.EditCampaignDMPageController = class {
    constructor(docId){
        this._docId = docId;
        self.fbPlayersManager.beginListening(this.updatePlayers.bind(this));
        self.fbCampaignManager.beginListening(this.updateView.bind(this));

        // Cancel Button Listener
        document.querySelector("#cancelButton").onclick = (event) => {
            window.location.href = `/pages/campaignpage.html?docId=${docId}`;
            return;
        }

        // Save Button Listener
        document.querySelector("#saveButton").onclick = (event) => {
            const newCampaignName = document.querySelector("#newCampaignNameInput").value;
            const newCampaignDesc = document.querySelector("#newDescInput").value;
            const newName = document.querySelector("#newDMNameInput").value;

            self.fbCampaignManager.updateInformation(newCampaignName, newCampaignDesc)
            .then(() => {
                return self.fbPlayersManager.updateName(newName);
            })
            .then(() => {
                window.location.href = `/pages/campaignpage.html?docId=${docId}`;
                return;
            })
        }
    }

    updateView(){
        document.querySelector("#newCampaignNameInput").value = self.fbCampaignManager.name;
        document.querySelector("#newDescInput").value = self.fbCampaignManager.description;
    }

    updatePlayers(){
        // DM Card
        const newDMList = htmlToElement('<div id="DMList" style="width:100%"></div>');

        self.fbPlayersManager.getPlayerAtIndex(0)
        .then((player) => {
            const newDMCard = this._createEditSelfCard(player);
            newDMCard.querySelector("#editIcon").onclick = (event) => {
                newDMCard.querySelector("input").click();
            };
            // File Selector Listener
            newDMCard.querySelector("input").addEventListener("change", (event) => {
                const file = event.target.files[0];
                const id = self.fbAuthManager.uid + ":icon:" + Date.now();
                const storageRef = firebase.storage().ref().child(id);
                storageRef.put(file)
                .then((uploadTaskSnapshot) => {
                    console.log("File uploaded");
                    storageRef.getDownloadURL().then((downloadUrl) => {
                    self.fbPlayersManager.updateIcon(downloadUrl, id);
                    });
                    console.log("Uploading file");
                });
            });
            newDMList.appendChild(newDMCard);
        });

        const oldDMList = document.querySelector("#DMList");
        const parentElDM = oldDMList.parentElement;
		oldDMList.removeAttribute("id");
		oldDMList.hidden = true;

        parentElDM.insertBefore(newDMList, oldDMList.nextSibling);

        self.fbPlayersManager.name
        .then((curName) => {
            document.querySelector("#newDMNameInput").value = curName;
        });

        // Player Cards
        const newPlayerList = htmlToElement('<div id="playerList" style="width:100%"></div>');

		for(let i = 1; i < self.fbPlayersManager.length; i++){
            self.fbPlayersManager.getPlayerAtIndex(i)
            .then((player) => {
                const newPlayerCard = this._createEditPlayerCard(player);
                newPlayerCard.querySelector("i").onclick = (event) => {
                    self.fbCampaignManager.removePlayer(player.id);
                };
                newPlayerList.appendChild(newPlayerCard);
            });
		}

        const oldPlayerList = document.querySelector("#playerList");
        const parentEl = oldPlayerList.parentElement;
		oldPlayerList.removeAttribute("id");
		oldPlayerList.hidden = true;

        parentEl.insertBefore(newPlayerList, oldPlayerList.nextSibling);
    }

    _createEditSelfCard(player){
        return htmlToElement(`
        <div id="playerCard" class="my-row bMargin" style="width:100%; justify-content: left; text-align: left;">
            <img style="position:relative;" src="${player.icon}">
            <i class="material-icons" style="position:absolute; color:rgba(255,255,255,0.9); margin-left:8px;" id="editIcon">add_circle</i>
            <input type="file" hidden>
            <div style="width:100%"><input type="text" class="pageInput noMargin" style="width:90%" id="newDMNameInput"></div>
        </div>`)
    }

    _createEditPlayerCard(player){
        return htmlToElement(`
        <div id="playerCard" class="my-row bMargin" style="width:100%; justify-content: left; text-align: left;">
            <i class="material-icons" style="color: rgba(255,255,255,0.4); margin-right:10px;">close</i>
            <img src="${player.icon}">
            <div>${player.name}</div>
        </div>`);
    }
}

self.EditCampaignPlayerPageController = class {
    constructor(docId){
        this._docId = docId;
        self.fbPlayersManager.beginListening(this.updatePlayers.bind(this));
        self.fbCampaignManager.beginListening(this.updateView.bind(this));

        // Cancel Button Listener
        document.querySelector("#cancelButton").onclick = (event) => {
            window.location.href = `/pages/campaignpage.html?docId=${docId}`;
            return;
        }

        // Save Button Listener
        document.querySelector("#saveButton").onclick = (event) => {
            const newName = document.querySelector("#newPlayerNameInput").value;

            self.fbPlayersManager.updateName(newName)
            .then(() => {
                window.location.href = `/pages/campaignpage.html?docId=${docId}`;
                return;
            })
        }

    }

    updateView(){
        document.querySelector("#campaignName").innerHTML = self.fbCampaignManager.name;
        document.querySelector("#joinCode").innerHTML = "Join Code: " + self.fbCampaignManager.id;
        document.querySelector("#campaignDescription").innerHTML = self.fbCampaignManager.description;
    }

    updatePlayers(){
        // DM Card
        const newDMList = htmlToElement('<div id="DMList" style="width:100%"></div>');

        self.fbPlayersManager.getPlayerAtIndex(0)
        .then((player) => {
            const newDMCard = this._createPlayerCard(player);
            newDMList.appendChild(newDMCard);
        });

        const oldDMList = document.querySelector("#DMList");
        const parentElDM = oldDMList.parentElement;
		oldDMList.removeAttribute("id");
		oldDMList.hidden = true;

        parentElDM.insertBefore(newDMList, oldDMList.nextSibling);

        // Player Cards
        const newPlayerList = htmlToElement('<div id="playerList" style="width:100%"></div>');

		for(let i = 1; i < self.fbPlayersManager.length; i++){
            self.fbPlayersManager.getPlayerAtIndex(i)
            .then((player) => {
                if(player.id == self.fbAuthManager.uid){
                    const newPlayerCard = this._createEditSelfCard(player);
                    newPlayerCard.querySelector("#editIcon").onclick = (event) => {
                        newPlayerCard.querySelector("input").click();
                    };
                    // File Selector Listener
                    newPlayerCard.querySelector("input").addEventListener("change", (event) => {
                        const file = event.target.files[0];
                        const id = self.fbAuthManager.uid + ":icon:" + Date.now();
                        const storageRef = firebase.storage().ref().child(id);
                        storageRef.put(file)
                        .then((uploadTaskSnapshot) => {
                            console.log("File uploaded");
                            storageRef.getDownloadURL().then((downloadUrl) => {
                                return self.fbPlayersManager.updateIcon(downloadUrl, id);
                            })
                        }) 
                        console.log("Uploading file");
                    });
                    newPlayerList.appendChild(newPlayerCard);
                    self.fbPlayersManager.name
                    .then((curName) => {
                        document.querySelector("#newPlayerNameInput").value = curName;
                    });
                } else {
                    const newPlayerCard = this._createPlayerCard(player);
                    newPlayerList.appendChild(newPlayerCard);
                }
            });
		}

        const oldPlayerList = document.querySelector("#playerList");
        const parentEl = oldPlayerList.parentElement;
		oldPlayerList.removeAttribute("id");
		oldPlayerList.hidden = true;

        parentEl.insertBefore(newPlayerList, oldPlayerList.nextSibling);
    }

    _createEditSelfCard(player){
        return htmlToElement(`
        <div id="playerCard" class="my-row bMargin" style="width:100%; justify-content: left; text-align: left;">
            <img style="position:relative;" src="${player.icon}">
            <i class="material-icons" style="position:absolute; color:rgba(255,255,255,0.9); margin-left:8px;" id="editIcon">add_circle</i>
            <input type="file" hidden>
            <div style="width:100%"><input type="text" class="pageInput noMargin" style="width:90%" id="newPlayerNameInput"></div>
        </div>`)
    }

    _createPlayerCard(player){
        console.log(player);
        return htmlToElement(`
        <div id="playerCard" class="my-row bMargin">
            <img src="${player.icon}">
            <div>${player.name}</div>
        </div>`);
    }

}

///////////////////////////////////////////////////// MAP PAGE

self.CreateMapPageController = class {
    constructor(docId, editingMode) {
        if (docId) {
            self.fbMapManager = new self.FbMapManager(docId);
            self.fbMapManager.beginListening(this.updateView.bind(this));
        }

        // Hide upload button if in editing mode
        if (editingMode == "true") {
            document.querySelector("#uploadFileButtonCreateMap").style.display = "none";
        } else {
            // Upload File Button Listener
            document.querySelector("#uploadFileButtonCreateMap").onclick = (event) => {
                document.querySelector("#fileUploaded").style.display = "none";
                document.querySelector("#inputFileCreateMap").click();
            }

        // Cancel Button Listener
        document.querySelector("#cancelButton").onclick = (event) => {
            if(self.fbMapManager && editingMode != "true") {
                document.querySelector("#fileUploaded").style.display = "none";
                document.querySelector("#uploadFileButtonCreateMap").onclick = (event) => {
                    document.querySelector("#inputFileCreateMap").click();
                }
                document.querySelector("#mapImg").src = "";
                document.querySelector("#widthInput").value = 0;
                document.querySelector("#lengthInput").value = 0;
                self.fbMapManager.delete()
                .then(() => self.fbMapManager = null);
            } else if (editingMode == "true") {
                window.location.href = "/pages/viewMap.html?docId=" + docId;
                return;
            } else {
                window.location.href = "/pages/homepage.html";
                return;
            }
        }

            // File Selector Listener
            document.querySelector("#inputFileCreateMap").addEventListener("change", (event) => {
                const file = event.target.files[0];
                const id = fbAuthManager.uid + ":map:" + Date.now();
                const storageRef = firebase.storage().ref().child(id);
                storageRef.put(file).then((uploadTaskSnapshot) => {
                    console.log("File uploaded");
                    storageRef.getDownloadURL().then((downloadUrl) => {
                    self.fbMapsManager.addMap(downloadUrl, id)
                    .then((docref) => {
                            self.fbMapManager = new self.FbMapManager(docref);
                            self.fbMapManager.beginListening(() => {});
                    });
                    return downloadUrl;
                    })
                    .then((downloadUrl) => {
                        document.querySelector("#mapImg").src = downloadUrl;
                        document.querySelector("#uploadFileButtonCreateMap").onclick = (event) => {
                            document.querySelector("#fileUploaded").style.display = "block";
                        };
                    })
                });
                console.log("Uploading file");
            });
        }

        // Next Button Listener
        document.querySelector("#nextButton").onclick = (event) => {
            const width = document.querySelector("#widthInput").value;
            const length = document.querySelector("#lengthInput").value;

            document.querySelector("#mapNotReady").style.display = "none";
            document.querySelector("#noWidth").style.display = "none";
            document.querySelector("#noLength").style.display = "none";

            if(self.fbMapManager == null){
                document.querySelector("#mapNotReady").style.display = "block";
            } else if (width == 0) {
                document.querySelector("#noWidth").style.display = "block";
            } else if (length == 0) {
                document.querySelector("#noLength").style.display = "block";
            } else {
                self.fbMapManager.updateDimension(width, length)
                .then(() => {
                    window.location.href = `/pages/editmapname.html?docId=${self.fbMapManager.id}&editingMode=${editingMode}`;
                    return;
                })
            }
        }
    }

    updateView() {
        console.log(`Width: ${self.fbMapManager.width}, Length: ${self.fbMapManager.length}, url: ${self.fbMapManager.url}`);
        document.querySelector("#widthInput").value = self.fbMapManager.width;
        document.querySelector("#lengthInput").value = self.fbMapManager.length;
        document.querySelector("#mapImg").src = self.fbMapManager.url;
    }
}

self.EditMapNamePageController = class {
    constructor(docId, editingMode) {
        self.fbMapManager = new self.FbMapManager(docId);
        self.fbMapManager.beginListening(this.updateView.bind(this));

        // Back Button Listener
        document.querySelector("#backButton").onclick = () => {
            window.location.href = `/pages/createmappage.html?docId=${docId}&editingMode=${editingMode}`;
            return;
        }

        // Save Button Listener
        document.querySelector("#saveButton").onclick = () => {
            const name = document.querySelector("#nameInput").value;
            if (name == "") {
                document.querySelector("#noName").style.display = "block";
            } else {
                self.fbMapManager.updateName(name)
                    .then(() => {
                        // window.location.href = "/pages/viewMap.html?=" + docId;
                        window.location.href = "/pages/homepage.html";
                        return;
                    });
            }
        }

    }

    updateView() {
        const savedName = self.fbMapManager.name;
        document.querySelector("#nameInput").value = savedName;
        document.querySelector("#mapImg").src = self.fbMapManager.url;
    }
}

self.FbMapsManager = class {
    constructor(){
        this._documentSnapshots = [];
        this._unsubscribe = null;
        this._ref = firebase.firestore().collection(self.FB_COLLECTION_MAP);
    }    

    beginListening(changeListener) {
        let query = this._ref.where(self.FB_KEY_MAP_AUTHOR, "==", self.fbAuthManager.uid);
        if (this._uid) {
            query = query.orderBy(self.FB_KEY_MAP_NAME, "desc");
        }
        this._unsubscribe = query
            .onSnapshot((querySnapshot) => {
                this._documentSnapshots = querySnapshot.docs;
                changeListener();
            });
    }

    stopListening() {
        this._unsubscribe();
    }

    addMap(url, savedAs){
		return this._ref.add({
			[self.FB_KEY_MAP_URL]: url,
			[self.FB_KEY_MAP_AUTHOR]: self.fbAuthManager.uid,
			[self.FB_KEY_WIDTH]: 0,
            [self.FB_KEY_LENGTH]: 0,
            [self.FB_KEY_MAP_NAME]: "",
            [self.FB_KEY_MAP_SAVEDAS]: savedAs,
        })
        .then((docref) => {
            return docref.id;
        })
    }

    getMapAtIndex(index){
        const docSnapshot = this._documentSnapshots[index];
        const map = new self.SingleMap(
            docSnapshot.id,
            docSnapshot.get(self.FB_KEY_MAP_NAME),
			docSnapshot.get(self.FB_KEY_MAP_URL),
        );
        return map;
    }

    get length(){
        return this._documentSnapshots.length;
    }
}

self.FbMapManager = class {
    constructor(id) {
        this._ref = firebase.firestore().collection(self.FB_COLLECTION_MAP).doc(id);
		this._documentSnapshot = {};
		this._unsubscribe = null;
        this._id = id;
		console.log(`Listening to ${this._ref.path}`);
    }

    beginListening(changeListener){
		this._ref.onSnapshot((doc) => {
			if(doc.exists){
				console.log("Doc data: ", doc.data());
				this._documentSnapshot = doc;
				changeListener();
			} else {
				console.log("No such document");
			}
		});
	}

	stopListening(){
		this._unsubscribe();
	}

	updateDimension(width, length){
		return this._ref.update({
			[self.FB_KEY_WIDTH]: width,
			[self.FB_KEY_LENGTH]: length,
		});
    }
    
    updateName(newName){
        return this._ref.update({
            [self.FB_KEY_MAP_NAME]: newName,
        });
    }

	delete(){
        return this._ref.delete()
        .then(() => firebase.storage().ref().child(self.fbMapManager.savedAs).delete());
    }

    get id(){
        return this._id;
    }
    
    get url(){
        return this._documentSnapshot.get(self.FB_KEY_MAP_URL);
    }

    get author(){
        return this._documentSnapshot.get(self.FB_KEY_MAP_AUTHOR);
    }

    get width(){
        return this._documentSnapshot.get(self.FB_KEY_WIDTH);
    }

    get length(){
        return this._documentSnapshot.get(self.FB_KEY_LENGTH);
    }

    get name(){
        return this._documentSnapshot.get(self.FB_KEY_MAP_NAME);
    }
    
    get savedAs(){
        return this._documentSnapshot.get(self.FB_KEY_MAP_SAVEDAS);
    }   
}

self.SingleMap = class {
    constructor(docid, name, url){
        this.docid = docid;
        this.name = name;
        this.url = url;
    }
}

///////////////////////////////////////////////////// HOME PAGE

self.HomePageController = class {
    constructor() {
        self.fbMapsManager.beginListening(this.updateMapList.bind(this));
        self.fbCampaignsManager.beginListening(this.updateCampaignList.bind(this));
    }

    updateMapList() {
		const newList = htmlToElement('<div id="homePageMapList" class="my-row"></div>');

		for(let i = 0; i < self.fbMapsManager.length; i++){
            const map = self.fbMapsManager.getMapAtIndex(i);
            
            console.log(map);

            const newMapCard = this._createMapCard(map);

			newList.appendChild(newMapCard);
		}

		const oldList = document.querySelector("#homePageMapList");
		oldList.removeAttribute("id");
		oldList.hidden = true;

		oldList.parentElement.appendChild(newList);
	}

	_createMapCard(map){
		return htmlToElement(`
        <a class="h-list-element my-col btn" href="/pages/viewmap.html?docId=${map.docid}">
            <img class="card-img-top h-list-img" src="${map.url}">
            <h5>${map.name}</h5>
        </a>`);
    }

    updateCampaignList() {
        const newCampaignList = htmlToElement('<div id="homePageCampaignList" class="my-row"></div>');

        console.log(self.fbCampaignsManager.length);

        for(let i = 0; i < self.fbCampaignsManager.length; i++){
            self.fbCampaignsManager.getCampaignAtIndex(i).then((campaign) => {
                const newCampaignCard = this._createCampaignCard(campaign);
                newCampaignList.appendChild(newCampaignCard);
            });
           
        }

        const oldList = document.querySelector("#homePageCampaignList");
        oldList.removeAttribute("id");
        oldList.hidden = true;

        oldList.parentElement.appendChild(newCampaignList);
    }

    _createCampaignCard(campaign){
        return htmlToElement(`
        <a class="h-list-element my-col btn" href="/pages/campaignpage.html?docId=${campaign.docid}">
            <img class="card-img-top h-list-img" src="${campaign.photo}">
            <h5>${campaign.name}</h5>
        </a>`)
    }
}

///////////////////////////////////////////////////// SELECT MAP PAGE

self.SelectMapPageController = class {
    constructor(docId) {
        this._docId = docId;
        self.fbMapsManager.beginListening(this.updateMapList.bind(this));
    }

    updateMapList() {
		const newList = htmlToElement('<div id="selectMapList" class="text-center my-row"></div>');

		for(let i = 0; i < self.fbMapsManager.length; i++){
            const map = self.fbMapsManager.getMapAtIndex(i);
            console.log(map);
            const newMapCard = this._createMapCard(map);

            newMapCard.onclick = (event) => {
                self.fbCampaignManager.updateMap(map.url, map.name)
                .then(() => {
                    window.location.href = `/pages/room.html?docId=${this._docId}`;
                    return;
                })
            }

			newList.appendChild(newMapCard);
		}

		const oldList = document.querySelector("#selectMapList");
		oldList.removeAttribute("id");
		oldList.hidden = true;

		oldList.parentElement.appendChild(newList);
	}

	_createMapCard(map){
		return htmlToElement(`
        <a class="h-list-element my-col btn">
            <img class="card-img-top h-list-img" src="${map.url}">
            <h5>${map.name}</h5>
        </a>`);
    }
}

///////////////////////////////////////////////////// VIEW MAP PAGE

self.ViewMapPageController = class {
    constructor(docId) {
        self.fbMapManager = new self.FbMapManager(docId);
        self.fbMapManager.beginListening(this.updateView.bind(this));

        // Delete Map Button Listener
        document.querySelector("#deleteMapButton").onclick = () => {
            $("#deleteMapModal").modal("toggle");
        }

        // Edit Map Button Listener
        document.querySelector("#editMapButton").onclick = () => {
            window.location.href = `/pages/createmappage.html?docId=${self.fbMapManager.id}&editingMode=true`;
            return;
        }

    }

    updateView() {
        document.querySelector("#mapName").innerHTML = self.fbMapManager.name;
        document.querySelector("#mapImg").src = self.fbMapManager.url;
    }
    
}

///////////////////////////////////////////////////// ROOM PAGE

self.RoomPageController = class {
    constructor(docId){
        this._docId = docId;
        self.fbCampaignManager.beginListening(this.updateView.bind(this));

        // Exit Room Controller 
        document.querySelector("#exitRoomButton").onclick = (event) => {
            window.location.href = `/pages/campaignpage.html?docId=${this._docId}`;
            return;
        }
    }

    updateView(){
        document.querySelector("#mapName").innerHTML = self.fbCampaignManager.mapName;
        document.querySelector("#mapDisplay").src = self.fbCampaignManager.curMap;

        // in updateView due to race condition
        if(self.fbAuthManager.uid == self.fbCampaignManager.dmId){
            document.querySelector("#changeMapButton").style.display = "block";
            document.querySelector("#changeMapButton").onclick = (event) => {
                window.location.href = "/pages/selectmappage.html?docId=" + this._docId;
                return;
            }
        }

    }
}

///////////////////////////////////////////////////// SETTINGS BAR

self.SettingsBarController = class {
    constructor(){
        self.fbUserManager.beginListening(this.updateView.bind(this));

        // Change Username Button Listener
        document.querySelector("#changeUsername").onclick = (event) => {
            document.querySelector("#playerCard").style.display = "none";
            document.querySelector("#newNameInput").value = "";
            document.querySelector("#editName").style.display = "inline-flex";
        }

        // Change Icon Button Listener
        document.querySelector("#changeIcon").onclick = (event) => {
            document.querySelector("#inputFile").click();
        }

        // Cancel Button Listener
        document.querySelector("#newNameCancel").onclick = (event) => {
            document.querySelector("#playerCard").style.display = "inline-flex";
            document.querySelector("#editName").style.display = "none";
        }

        // Submit Button Listener 
        document.querySelector("#newNameSubmit").onclick = (event) => {
            const name = document.querySelector("#newNameInput").value;
            document.querySelector("#playerCard").style.display = "inline-flex";
            document.querySelector("#editName").style.display = "none";

            self.fbUserManager.updateUsername(name);
        }

        // File Selector Listener
        document.querySelector("#inputFile").addEventListener("change", (event) => {
            const file = event.target.files[0];
            const id = self.fbAuthManager.uid + ":icon:" + Date.now();
            const storageRef = firebase.storage().ref().child(id);
            storageRef.put(file)
            .then((uploadTaskSnapshot) => {
                console.log("File uploaded");
                storageRef.getDownloadURL().then((downloadUrl) => {
                self.fbUserManager.updateIcon(downloadUrl, id);
                });
                console.log("Uploading file");
            });
        });
    }

    updateView(){
        document.querySelector("#accountName").innerHTML = self.fbUserManager.username;
        document.querySelector("#settingsIcon").src = self.fbUserManager.icon;
    }
}

///////////////////////////////////////////////////// MAIN

self.main = function () {
    self.fbAuthManager = new self.FbAuthManager();
    self.fbUserManager = new self.FbUserManager();
    self.fbAuthManager.beginListening(() => {
        console.log("isSignedIn = ", self.fbAuthManager.isSignedIn);
        self.checkForRedirects();
        self.initializePage();
    });
}

self.main();