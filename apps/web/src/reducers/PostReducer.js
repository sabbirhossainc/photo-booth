import { actions } from "../actions";

const initialState = {
  posts: [],
  post: null,
  loading: false,
  error: null,
  loadingInfinity: false,
  errorInfinity: null,
  success: null,
};

const postReducer = (state, action) => {
  switch (action.type) {
    case actions.post.DATA_FETCHING: {
      return {
        ...state,
        error: null,
        success: null,
        loading: true,
      };
    }
    case actions.post.DATA_FETCHING_INFINITY: {
      return {
        ...state,
        error: null,
        success: null,
        errorInfinity: null,
        loadingInfinity: true,
      };
    }

    case actions.post.DATA_FETCHED: {
      return {
        ...state,
        posts: action.data,
        error: null,
        success: action.success,
        loading: false,
      };
    }

    case actions.post.DATA_FETCHED_INFINITY: {
      return {
        ...state,
        posts: action.data,
        errorInfinity: null,
        loadingInfinity: false,
        error: null,
        loading: false,
        success: action.success,
      };
    }

    case actions.post.DETAILS_DATA_FETCHED: {
      return {
        ...state,
        post: action.data,
        error: null,
        success: action.success,
        loading: false,
      };
    }

    case actions.post.DATA_FETCH_ERROR: {
      return {
        ...state,
        success: null,
        error: action.error,
        loading: false,
      };
    }
    case actions.post.DATA_FETCH_INFINITY_ERROR: {
      return {
        ...state,
        errorInfinity: action.errorInfinity,
        loadingInfinity: false,
        error: null,
        loading: false,
        success: null,
      };
    }
    case actions.post.DATA_CREATED: {
      return {
        ...state,
        posts: [...state.posts, action.data],
        error: null,
        success: action.success,
        loading: false,
      };
    }

    case actions.post.POST_DELETED: {
      return {
        ...state,
        posts: state.posts.filter((item) => item.id !== action.data),
        error: null,
        success: action.success,
        loading: false,
      };
    }

    case actions.post.COMMENT_DELETE: {
      return {
        ...state,
        error: null,
        success: action.success,
        loading: false,
      };
    }

    case actions.post.POST_LIKE_DISLIKE: {
      return {
        ...state,
        error: null,
        success: action.success,
        loading: false,
      };
    }
    case actions.post.COMMENT_DATA_FETCHED: {
      return {
        ...state,
        error: null,
        success: action.success,
        loading: false,
      };
    }
    case actions.post.DATA_EDITED: {
      return {
        ...state,
        post: action.data,
        error: null,
        success: action.success,
        loading: false,
      };
    }

    case actions.post.POST_INIT: {
      return {
        posts: [],
        post: null,
        loading: false,
        error: null,
        loadingInfinity: false,
        errorInfinity: null,
        success: null,
      };
    }

    default: {
      return state;
    }
  }
};

export { initialState, postReducer };
