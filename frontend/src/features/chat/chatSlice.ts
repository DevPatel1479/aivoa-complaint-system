import { createSlice } from "@reduxjs/toolkit";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatState {
  messages: ChatMessage[];
}

const initialState: ChatState = {
  messages: [
    {
      id: "welcome",
      role: "assistant",
      content:
        "Welcome! Upload a complaint or paste the complaint text to begin AI analysis.",
    },
  ],
};

const chatSlice = createSlice({
  name: "chat",

  initialState,

  reducers: {
    addMessage(state, action) {
      state.messages.push(action.payload);
    },

    clearMessages(state) {
      state.messages = [];
    },
  },
});

export const { addMessage, clearMessages } =
  chatSlice.actions;

export default chatSlice.reducer;