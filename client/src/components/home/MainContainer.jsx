import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { IoSendSharp } from "react-icons/io5";
import { useDispatch, useSelector } from "react-redux";
import {
  getMsgThunk,
  sendImgThunk,
  sendMsgThunk,
} from "../../store/slices/message/message.thunk";
import { IoIosArrowBack } from "react-icons/io";
import ChatsLoader from "../loaders/ChatsLoader";
import { MdOutlineEmojiEmotions } from "react-icons/md";
import EmojiPicker from "emoji-picker-react";
import { LuCheck, LuCheckCheck, LuImagePlus } from "react-icons/lu";
import { ImagePage } from "./ImagePage";

const shortMonths = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const timeConverter = (date) =>
  date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const getDate = (date) => {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  const label = `${shortMonths[date.getMonth()]}-${String(date.getDate()).padStart(2, "0")}`;
  return date.getFullYear() !== today.getFullYear()
    ? `${label}-${date.getFullYear()}`
    : label;
};

const MainContainer = ({ onBack }) => {
  const { selectedUserState, userProfile } = useSelector(
    (state) => state.userReducer
  );
  const { messages, msgLoading, nextCursor, hasMore, loadingOlder } =
    useSelector((state) => state.messageReducer);
  const dispatch = useDispatch();

  const [emoji, setEmoji] = useState(false);
  const [message, setMessage] = useState("");
  const [images, setImages] = useState([]);
  const [viewImages, setViewImages] = useState([]);

  const boxRef = useRef(null);
  const prevHeightRef = useRef(null);

  const allMessages = messages?.filter(
    (msg) =>
      (msg.senderId === userProfile?._id &&
        msg.receiverId === selectedUserState?._id) ||
      (msg.senderId === selectedUserState?._id &&
        msg.receiverId === userProfile?._id)
  );

  useEffect(() => {
    if (selectedUserState?._id) {
      prevHeightRef.current = null;
      dispatch(getMsgThunk({ receiverId: selectedUserState._id }));
    }
  }, [selectedUserState?._id]);


  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    if (prevHeightRef.current !== null) {
      box.scrollTop += box.scrollHeight - prevHeightRef.current;
      prevHeightRef.current = null;
    } else {
      box.scrollTop = box.scrollHeight;
    }
  }, [messages]);

  const loadOlder = () => {
    if (!boxRef.current || !hasMore || loadingOlder || !nextCursor) return;

    prevHeightRef.current = boxRef.current.scrollHeight;
    dispatch(
      getMsgThunk({ receiverId: selectedUserState._id, pointer: nextCursor })
    )
      .unwrap()
      .catch(() => {
        prevHeightRef.current = null;
      });
  };

  const handleScroll = (e) => {
    if (e.currentTarget.scrollTop < 50) loadOlder();
  };

  const handleMsg = () => {
    if (!message.trim()) return;
    dispatch(
      sendMsgThunk({
        receiverId: selectedUserState?._id,
        message: message.trim(),
      })
    );
    setMessage("");
  };

  const handleImg = () => {
    dispatch(sendImgThunk({ receiverId: selectedUserState?._id, images }));
    setImages([]);
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    setImages([...images, ...files]);
    e.target.value = ""; // wahi file dobara chunne par bhi chale
  };

  const handleSingleRemove = (index) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleAllRemove = () => setImages([]);

  const previewImages = images.length ? images : viewImages;
  const isViewing = images.length === 0 && viewImages.length > 0;

  return (
    <>
      {selectedUserState ? (
        previewImages.length ? (
          <ImagePage
            show={isViewing}
            images={previewImages}
            handleSingleRemove={handleSingleRemove}
            handleAllRemove={isViewing ? () => setViewImages([]) : handleAllRemove}
            handleImg={handleImg}
          />
        ) : (
          <div className="flex flex-col h-screen ">
            {/* header */}
            <div className="w-full flex items-center justify-between pt-2 pb-5 mb-4 mt-5 px-5 border-1 border-[#1D232A] border-b-[#ffffff96]">
              <IoIosArrowBack
                onClick={onBack}
                className="mr-4 text-2xl cursor-pointer md:hidden"
              />

              <div className="avatar flex flex-none items-center">
                <div className="ring-primary ring-offset-base-100 w-14 rounded-full ring ring-offset-2">
                  <img src={selectedUserState?.avatar} />
                </div>
              </div>

              <div className="flex flex-col grow justify-center items-start">
                <h5 className="mx-4 text-xl font-bold">
                  {selectedUserState?.fullName}
                </h5>
                <h6 className="mx-4 text-[#ffffff96]">
                  {selectedUserState?.username}
                </h6>
              </div>
            </div>

            {/* conversation */}
            <div
              ref={boxRef}
              onScroll={handleScroll}
              className={`relative p-5 h-full ${msgLoading ? "overflow-y-hidden" : "overflow-y-auto"
                }`}
              onClick={() => setEmoji(false)}
            >
              {msgLoading ? (
                <ChatsLoader />
              ) : (
                <>
                  {loadingOlder && (
                    <p className="text-center text-sm opacity-50">Loading...</p>
                  )}

                  {allMessages?.map((msg) => (
                    <div
                      key={msg._id}
                      className={
                        userProfile?._id === msg.senderId
                          ? "chat chat-end"
                          : "chat chat-start"
                      }
                    >
                      {msg.images?.length > 0 && (
                        <div
                          onClick={() => setViewImages(msg.images)}
                          className="relative chat-bubble hover:cursor-pointer"
                        >
                          {msg.images.length > 1 && (
                            <span className="absolute left-0 top-0 flex justify-center items-center bg-black/50 h-full w-full z-10 text-2xl">
                              <span>+{msg.images.length}</span>
                            </span>
                          )}
                          <img
                            className="w-70 h-90"
                            src={msg.images[0]}
                            alt="img"
                          />
                        </div>
                      )}

                      {msg.message && (
                        <div className="chat-bubble">{msg.message}</div>
                      )}

                      <div
                        className={
                          userProfile?._id === msg.senderId
                            ? "chat-footer opacity-50 flex"
                            : "chat-footer opacity-50 flex flex-row-reverse"
                        }
                      >
                        <time className="text-xs opacity-50">
                          {getDate(new Date(msg.createdAt)) +
                            ", " +
                            timeConverter(new Date(msg.createdAt))}
                        </time>

                        <div>
                          <p className="flex justify-center items-center text-lg">
                            {msg.status == "sent" && <LuCheck />}
                          </p>
                          <p className="flex justify-center items-center text-lg">
                            {msg.status == "delivered" && <LuCheckCheck />}
                          </p>
                          <p className="flex justify-center items-center text-lg text-blue-400">
                            {msg.status == "seen" && <LuCheckCheck />}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* send controllers */}
            {emoji && (
              <div className="absolute bottom-20 left-2 lg:left-20 md:left-10">
                <EmojiPicker
                  width={300}
                  onEmojiClick={(e) => setMessage(message + e.emoji)}
                />
              </div>
            )}
            <div className="flex gap-[3%] items-center justify-between pt-2 mb-4">
              <div className="input input-lg text-lg w-full ml-3">
                <div
                  className={emoji ? "rounded-full bg-[#d8e4ea73] p-1" : "p-1"}
                >
                  <MdOutlineEmojiEmotions
                    className="text-2xl text-[#D8E4EA] cursor-pointer"
                    onClick={() => setEmoji(!emoji)}
                  />
                </div>
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleMsg()}
                  placeholder="Type here"
                  className="text-[18px]"
                />

                <div className="active:rounded-full active:bg-[#d8e4ea73] p-1 duration-200">
                  <input
                    type="file"
                    id="imageUpload"
                    className="hidden"
                    multiple
                    onChange={handleImageUpload}
                    accept="image/*"
                  />
                  <label htmlFor="imageUpload">
                    <LuImagePlus className="text-2xl text-[#D8E4EA] cursor-pointer" />
                  </label>
                </div>
              </div>

              <div className="pr-2">
                <button
                  onClick={handleMsg}
                  className="bg-blue-600 text-md font-semibold cursor-pointer hover:opacity-[0.9] active:translate-y-[1px] px-4 py-3.5 rounded-sm text-xl"
                >
                  <IoSendSharp />
                </button>
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="text-gray-300 h-[90vh] flex flex-col justify-center items-center">
          <div>
            <h1 className="font-bold text-xl text-center mb-2">
              Wellcome to Chat Up!
            </h1>
            <p className="text-lg">
              Select the user from the left Sidebar to start Chat.
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default MainContainer;