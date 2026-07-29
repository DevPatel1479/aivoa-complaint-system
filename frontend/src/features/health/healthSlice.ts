import {
  createAsyncThunk,
  createSlice,
} from "@reduxjs/toolkit";

import { complaintApi } from "../../api/complaintApi";

export const checkHealth =
  createAsyncThunk(
    "health/check",
    async () => {
      const res = await complaintApi.health();
      return res.data;
    }
  );

interface HealthState {
  loading: boolean;
  online: boolean;
  service: string;
}

const initialState: HealthState = {
  loading: false,
  online: false,
  service: "",
};

const healthSlice = createSlice({
  name: "health",

  initialState,

  reducers: {},

  extraReducers(builder) {
    builder

      .addCase(checkHealth.pending, (state) => {
        state.loading = true;
      })

      .addCase(checkHealth.fulfilled, (state, action) => {
        state.loading = false;
        state.online = true;
        state.service = action.payload.service;
      })

      .addCase(checkHealth.rejected, (state) => {
        state.loading = false;
        state.online = false;
      });
  },
});

export default healthSlice.reducer;