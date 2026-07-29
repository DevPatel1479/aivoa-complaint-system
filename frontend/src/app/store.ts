import { configureStore } from "@reduxjs/toolkit";

import complaintReducer from "../features/complaint/complaintSlice";
import chatReducer from "../features/chat/chatSlice";
import healthReducer from "../features/health/healthSlice";

export const store = configureStore({
  reducer: {
    complaint: complaintReducer,
    chat: chatReducer,
    health: healthReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch;