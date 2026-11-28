import "dotenv/config";

import app from "./app.js";
import {connectDatabase} from "./config/database.js";

import { startMeetingDeletionWorker } from "./services/meetingDeletion.service.js";
import { startMeetingWorker } from "./services/meetingProcessing.service.js";

const PORT = process.env.PORT || 5000;

async function startServer(){
    await connectDatabase();
    startMeetingWorker();
    startMeetingDeletionWorker();

    app.listen(PORT, () => {
        console.log(`MeetMind API is running on port ${PORT}`);
    });
}

startServer();