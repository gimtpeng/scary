cmake_minimum_required(VERSION 3.16)
project(LucidCheck LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(LucidCheck WIN32
    src/main.cpp
)

target_include_directories(LucidCheck PRIVATE src)

if(WIN32)
    target_link_libraries(LucidCheck PRIVATE
        opengl32
        glu32
        winmm
        user32
        gdi32
    )
endif()
