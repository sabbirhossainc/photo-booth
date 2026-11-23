import { actions } from "../actions";

const initialState = {
  user: null,
  posts: [],
  postsLoaded: false,
  loading: false,
  success: null,
  error: null,
};

const profileReducer = (state, action) => {
  switch (action.type) {
    case actions.profile.DATA_FETCHING: {
      return {
        ...state,
        error: null,
        success: null,
        posts: [],
        postsLoaded: false,
        loading: true,
      };
    }

    case actions.profile.POSTS_FETCHED: {
      return {
        ...state,
        posts: action.data,
        postsLoaded: true,
      };
    }

    case actions.profile.DATA_FETCHED: {
      return {
        ...state,
        loading: false,
        success: action.success,
        user: action.data,
      };
    }

    case actions.profile.DATA_FETCH_ERROR: {
      return {
        ...state,
        loading: false,
        error: action.error,
        success: null,
      };
    }

    case actions.profile.USER_DATA_EDITED: {
      return {
        ...state,
        loading: false,
        user: action.data,
        error: null,
        success: action.success,
      };
    }

    case actions.profile.USER_PASSWORD_RESET: {
      return {
        ...state,
        loading: false,
        error: null,
        success: action.success,
      };
    }

    case actions.profile.IMAGE_UPDATED: {
      return {
        ...state,
        loading: false,
        user: {
          ...state.user,
          avatar: action.data.avatar,
        },
        success:action.success,
      };
    }

    default: {
      return state;
    }
  }
};

export { initialState, profileReducer };
