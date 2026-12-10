from django.contrib import admin
from . import models
for m in (models.Course, models.Chapter, models.ChapterContent, models.RevisionNote, models.Resource):
    admin.site.register(m)
